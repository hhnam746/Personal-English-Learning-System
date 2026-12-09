import { supabase } from '@/lib/supabase'
import { getActiveLanguage, getCurrentUserId } from '@/lib/supabase-helpers'
import type { Page } from '@/types/api.type'
import type { Session } from '@/features/practice/types'

export interface LearningProgress {
  vocabularyId: string
  meaningId: string
  meaningVi: string
  term: string
  level: number
  isSuspended: boolean
  firstLearnedAt: string | null
  lastReviewedAt: string | null
  nextReviewAt: string | null
  lapses?: number
  easeFactor?: number
}

interface ProgressRow {
  vocabulary_id: string
  meaning_id: string | null
  level: number
  is_suspended: boolean
  first_learned_at: string | null
  last_reviewed_at: string | null
  next_review_at: string | null
  lapses?: number | null
  ease_factor?: number | null
  vocabularies: {
    term: string
    language: string
    deleted_at: string | null
    vocabulary_meanings: { id: string; meaning_vi: string }[]
  } | null
}

const progressService = {
  meanings: async (
    params: {
      dueOnly?: boolean
      level?: number
      suspended?: boolean
      pageSize: number
    },
    signal?: AbortSignal
  ): Promise<Page<LearningProgress>> => {
    const userId = await getCurrentUserId()
    const language = getActiveLanguage()
    const nowIso = new Date().toISOString()

    let query = supabase
      .from('learning_progress')
      .select(
        `
        vocabulary_id, meaning_id, level, is_suspended,
        first_learned_at, last_reviewed_at, next_review_at, lapses, ease_factor,
        vocabularies!inner (
          term, language, deleted_at,
          vocabulary_meanings ( id, meaning_vi )
        )
      `
      )
      .eq('user_id', userId)
      .is('vocabularies.deleted_at', null)
      .eq('vocabularies.language', language)

    if (params.suspended !== undefined) {
      query = query.eq('is_suspended', params.suspended)
    }
    if (params.level !== undefined) {
      query = query.eq('level', params.level)
    }
    if (params.dueOnly) {
      query = query
        .eq('is_suspended', false)
        .gt('level', 0)
        .or(`next_review_at.is.null,next_review_at.lte.${nowIso}`)
    }
    if (signal) query = query.abortSignal(signal)

    const { data, error } = await query
      .order('next_review_at', { ascending: true, nullsFirst: true })
      .limit(Math.max(1, params.pageSize))

    if (error) throw new Error(error.message)

    const rows = (data || []) as unknown as ProgressRow[]
    const items: LearningProgress[] = rows.map((r) => {
      const meanings = r.vocabularies?.vocabulary_meanings || []
      const firstMeaning =
        meanings.find((m) => m.id === r.meaning_id) || meanings[0]
      return {
        vocabularyId: r.vocabulary_id,
        meaningId: firstMeaning?.id || r.vocabulary_id,
        meaningVi: firstMeaning?.meaning_vi || 'Chưa có nghĩa',
        term: r.vocabularies?.term || '',
        level: r.level,
        isSuspended: r.is_suspended,
        firstLearnedAt: r.first_learned_at,
        lastReviewedAt: r.last_reviewed_at,
        nextReviewAt: r.next_review_at,
        lapses: r.lapses ?? 0,
        easeFactor: Number(r.ease_factor ?? 2.5)
      }
    })

    return {
      items,
      pageNumber: 1,
      pageSize: params.pageSize,
      totalItems: items.length
    }
  },

  due: async (signal?: AbortSignal) =>
    progressService.meanings(
      { dueOnly: true, suspended: false, pageSize: 5 },
      signal
    ),

  sessions: async (page: number, signal?: AbortSignal): Promise<Page<Session>> => {
    const userId = await getCurrentUserId()
    const language = getActiveLanguage()
    const pageSize = 7
    const from = (Math.max(1, page) - 1) * pageSize
    const to = from + pageSize - 1

    let query = supabase
      .from('practice_sessions')
      .select(
        `
        id, status, started_at, finished_at,
        session_words (
          id, vocabulary_id, meaning_id, source, level_at_start, is_legacy,
          vocabularies ( term, ipa, image_url, language )
        )
      `,
        { count: 'exact' }
      )
      .eq('user_id', userId)
      .eq('language', language)
      .order('started_at', { ascending: false })
      .range(from, to)

    if (signal) query = query.abortSignal(signal)

    const { data, count, error } = await query
    if (error) throw new Error(error.message)

    const items: Session[] = (data || []).map((row) => {
      const wordsRaw = (row.session_words || []) as unknown as {
        id: string
        vocabulary_id: string
        meaning_id: string | null
        source: string
        level_at_start: number
        is_legacy: boolean
        vocabularies: { term: string; ipa: string | null; image_url: string | null; language: string } | null
      }[]
      return {
        id: row.id,
        status: row.status,
        startedAt: row.started_at,
        finishedAt: row.finished_at,
        answeredCount: row.status === 'completed' ? wordsRaw.length : 0,
        remainingCount: row.status === 'completed' ? 0 : wordsRaw.length,
        words: wordsRaw.map((w) => ({
          id: w.id,
          vocabularyId: w.vocabulary_id,
          meaningId: w.meaning_id,
          isLegacy: w.is_legacy,
          source: w.source,
          levelAtStart: w.level_at_start,
          term: w.vocabularies?.term || '',
          ipa: w.vocabularies?.ipa ?? null,
          imageUrl: w.vocabularies?.image_url ?? null,
          language: w.vocabularies?.language
        }))
      }
    })

    const totalItems = count ?? items.length
    return {
      items,
      pageNumber: page,
      pageSize,
      totalItems
    }
  }
}

export default progressService
