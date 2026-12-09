import { supabase } from '@/lib/supabase'
import { forecastGoldenTime, isLeech } from '@/lib/srs-engine'
import {
  getActiveLanguage,
  getCurrentUserId,
  recentLocalDates
} from '@/lib/supabase-helpers'
import type { Page } from '@/types/api.type'
import dailyProfileService from './daily-profile.service'
import type { DailyActivity, Dashboard } from './types'

interface DueRow {
  vocabulary_id: string
  meaning_id: string | null
  next_review_at: string | null
  level: number
  is_suspended: boolean
  vocabularies: {
    term: string
    language: string
    deleted_at: string | null
    vocabulary_meanings: { id: string; meaning_vi: string }[]
  } | null
}

const dashboardService = {
  due: async (
    signal?: AbortSignal
  ): Promise<Page<{ vocabularyId: string; meaningId: string; meaningVi: string; term: string }>> => {
    const userId = await getCurrentUserId()
    const language = getActiveLanguage()
    const nowIso = new Date().toISOString()

    let query = supabase
      .from('learning_progress')
      .select(
        `
        vocabulary_id, meaning_id, next_review_at, level, is_suspended,
        vocabularies!inner (
          term, language, deleted_at,
          vocabulary_meanings ( id, meaning_vi )
        )
      `
      )
      .eq('user_id', userId)
      .eq('is_suspended', false)
      .gt('level', 0)
      .is('vocabularies.deleted_at', null)
      .eq('vocabularies.language', language)
      .or(`next_review_at.is.null,next_review_at.lte.${nowIso}`)
      .order('next_review_at', { ascending: true, nullsFirst: true })
      .limit(5)

    if (signal) query = query.abortSignal(signal)

    const { data, error } = await query
    if (error) throw new Error(error.message)

    const rows = (data || []) as unknown as DueRow[]
    const items = rows.map((r) => {
      const meanings = r.vocabularies?.vocabulary_meanings || []
      const firstMeaning =
        meanings.find((m) => m.id === r.meaning_id) || meanings[0]
      return {
        vocabularyId: r.vocabulary_id,
        meaningId: firstMeaning?.id || r.vocabulary_id,
        meaningVi: firstMeaning?.meaning_vi || 'Chưa có nghĩa',
        term: r.vocabularies?.term || ''
      }
    })

    return {
      items,
      pageNumber: 1,
      pageSize: 5,
      totalItems: items.length
    }
  },

  get: async (days: number, signal?: AbortSignal): Promise<Dashboard> => {
    const userId = await getCurrentUserId()
    const language = getActiveLanguage()
    const now = new Date()
    const nowMs = now.getTime()

    let vocabQuery = supabase
      .from('vocabularies')
      .select(
        `
        id, is_suspended,
        vocabulary_meanings ( id, deleted_at ),
        learning_progress ( level, next_review_at, is_suspended, lapses )
      `
      )
      .eq('user_id', userId)
      .eq('language', language)
      .is('deleted_at', null)

    if (signal) vocabQuery = vocabQuery.abortSignal(signal)

    const dateList = recentLocalDates(days, now)
    const startDate = dateList[0]

    const [{ data: vocabs, error: vocabErr }, { data: activityRows }, dailyProfile] =
      await Promise.all([
        vocabQuery,
        supabase
          .from('daily_activity_logs')
          .select('*')
          .eq('user_id', userId)
          .gte('study_date', startDate)
          .order('study_date', { ascending: true }),
        dailyProfileService.getDailyProfile()
      ])

    if (vocabErr) throw new Error(vocabErr.message)

    const levelCounts = [0, 1, 2, 3, 4, 5].map((level) => ({ level, count: 0 }))
    let totalWords = 0
    let totalMeanings = 0
    let masteredMeanings = 0
    let learnedMeanings = 0
    let newMeanings = 0
    let availableNewMeanings = 0
    let dueMeanings = 0
    let leechCount = 0
    const futureReviewDates: (string | null)[] = []

    for (const v of vocabs || []) {
      totalWords++
      const activeMeanings = (
        (v.vocabulary_meanings as { id: string; deleted_at: string | null }[]) || []
      ).filter((m) => !m.deleted_at)
      const meaningCount = Math.max(1, activeMeanings.length)
      totalMeanings += meaningCount

      const progRaw = Array.isArray(v.learning_progress)
        ? v.learning_progress[0]
        : (v.learning_progress as {
            level: number
            next_review_at: string | null
            is_suspended: boolean
            lapses?: number | null
          } | null)

      const level = progRaw?.level ?? 0
      const suspended = progRaw?.is_suspended ?? v.is_suspended ?? false
      const lapses = progRaw?.lapses ?? 0
      const nextReviewAt = progRaw?.next_review_at ?? null

      if (level >= 0 && level <= 5) {
        levelCounts[level].count += 1
      }
      if (isLeech(lapses) && !suspended) {
        leechCount++
      }

      if (level === 0) {
        newMeanings += meaningCount
        if (!suspended) availableNewMeanings += meaningCount
      } else {
        learnedMeanings += meaningCount
        if (level === 5) masteredMeanings += meaningCount
        if (!suspended) {
          if (!nextReviewAt || Date.parse(nextReviewAt) <= nowMs) {
            dueMeanings++
          } else {
            futureReviewDates.push(nextReviewAt)
          }
        }
      }
    }

    const logByDate = new Map<string, DailyActivity>()
    let assessmentAnswers = 0
    let correctAssessments = 0
    let flashcardReviews = 0

    for (const row of activityRows || []) {
      const dateStr = String(row.study_date)
      const totalC = row.total_count ?? 0
      const correctC = row.correct_count ?? 0
      const fcC = row.flashcard_reviews ?? 0
      assessmentAnswers += totalC
      correctAssessments += correctC
      flashcardReviews += fcC

      logByDate.set(dateStr, {
        date: dateStr,
        assessmentAnswers: totalC,
        correctAssessments: correctC,
        reinforcementAnswers: 0,
        flashcardReviews: fcC,
        completedSessions: row.completed_sessions ?? 0,
        xpEarned: row.xp_earned ?? 0
      })
    }

    const activity: DailyActivity[] = dateList.map((d) => {
      return (
        logByDate.get(d) || {
          date: d,
          assessmentAnswers: 0,
          correctAssessments: 0,
          reinforcementAnswers: 0,
          flashcardReviews: 0,
          completedSessions: 0,
          xpEarned: 0
        }
      )
    })

    const forecast = forecastGoldenTime(futureReviewDates, now)
    forecast.dueNow = dueMeanings

    return {
      totalWords,
      totalMeanings,
      masteredMeanings,
      listeningAnswers: 0,
      correctListeningAnswers: 0,
      learnedMeanings,
      newMeanings,
      availableNewMeanings,
      dueMeanings,
      leechCount,
      forecast,
      dailyProfile,
      levels: levelCounts,
      assessmentAnswers,
      correctAssessments,
      accuracyPercent:
        assessmentAnswers > 0
          ? Math.round((correctAssessments / assessmentAnswers) * 100)
          : null,
      reinforcementAnswers: 0,
      flashcardReviews,
      activity
    }
  }
}

export default dashboardService
