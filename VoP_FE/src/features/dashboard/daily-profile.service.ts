import { supabase } from '@/lib/supabase'
import { computeStreakUpdate } from '@/lib/srs-engine'
import {
  getActiveLanguage,
  getCurrentUserId,
  localDateString,
  readCachedProfile,
  writeCachedProfile
} from '@/lib/supabase-helpers'

export interface DailyProfileSummary {
  dailyGoalWords: number
  xpTotal: number
  currentStreak: number
  longestStreak: number
  streakFreezes: number
  lastStudyDate: string | null
  todayWords: number
  todayXp: number
  reminderHour: number
}

const DEFAULT_PROFILE: DailyProfileSummary = {
  dailyGoalWords: 10,
  xpTotal: 0,
  currentStreak: 0,
  longestStreak: 0,
  streakFreezes: 1,
  lastStudyDate: null,
  todayWords: 0,
  todayXp: 0,
  reminderHour: 20
}

export interface ActivityDelta {
  wordsReviewed?: number
  wordsLearned?: number
  correctCount?: number
  totalCount?: number
  flashcardReviews?: number
  completedSessions?: number
  xpDelta?: number
}

const dailyProfileService = {
  async getDailyProfile(): Promise<DailyProfileSummary> {
    const cached = readCachedProfile(DEFAULT_PROFILE)
    try {
      const userId = await getCurrentUserId()
      const today = localDateString()

      const [{ data: profile, error: profErr }, { data: todayLog }] = await Promise.all([
        supabase
          .from('user_daily_profiles')
          .select('*')
          .eq('user_id', userId)
          .maybeSingle(),
        supabase
          .from('daily_activity_logs')
          .select('*')
          .eq('user_id', userId)
          .eq('study_date', today)
          .maybeSingle()
      ])

      if (profErr) {
        return cached
      }

      if (!profile) {
        const initial = {
          user_id: userId,
          daily_goal_words: cached.dailyGoalWords || 10,
          xp_total: 0,
          current_streak: 0,
          longest_streak: 0,
          streak_freezes: 1,
          last_study_date: null,
          reminder_hour: cached.reminderHour || 20,
          preferred_language: getActiveLanguage()
        }
        await supabase.from('user_daily_profiles').upsert(initial, { onConflict: 'user_id' })
      }

      const summary: DailyProfileSummary = {
        dailyGoalWords: profile?.daily_goal_words ?? cached.dailyGoalWords,
        xpTotal: profile?.xp_total ?? 0,
        currentStreak: profile?.current_streak ?? 0,
        longestStreak: profile?.longest_streak ?? 0,
        streakFreezes: profile?.streak_freezes ?? 1,
        lastStudyDate: profile?.last_study_date ?? null,
        todayWords: (todayLog?.words_reviewed ?? 0) + (todayLog?.words_learned ?? 0),
        todayXp: todayLog?.xp_earned ?? 0,
        reminderHour: profile?.reminder_hour ?? 20
      }
      writeCachedProfile(summary)
      return summary
    } catch {
      return cached
    }
  },

  async updateDailyGoal(dailyGoalWords: number): Promise<DailyProfileSummary> {
    const clamped = Math.min(200, Math.max(1, Math.round(dailyGoalWords)))
    const next = readCachedProfile(DEFAULT_PROFILE)
    next.dailyGoalWords = clamped
    writeCachedProfile(next)

    try {
      const userId = await getCurrentUserId()
      await supabase
        .from('user_daily_profiles')
        .upsert(
          {
            user_id: userId,
            daily_goal_words: clamped,
            updated_at: new Date().toISOString()
          },
          { onConflict: 'user_id' }
        )
    } catch {
      // Cached locally
    }
    return this.getDailyProfile()
  },

  async updateReminderHour(reminderHour: number): Promise<DailyProfileSummary> {
    const clamped = Math.min(23, Math.max(0, Math.round(reminderHour)))
    const next = readCachedProfile(DEFAULT_PROFILE)
    next.reminderHour = clamped
    writeCachedProfile(next)

    try {
      const userId = await getCurrentUserId()
      await supabase
        .from('user_daily_profiles')
        .upsert(
          {
            user_id: userId,
            reminder_hour: clamped,
            updated_at: new Date().toISOString()
          },
          { onConflict: 'user_id' }
        )
    } catch {
      // Cached locally
    }
    return this.getDailyProfile()
  },

  async recordStudyActivity(delta: ActivityDelta): Promise<void> {
    const today = localDateString()
    const xpGain = Math.max(0, delta.xpDelta ?? 0)

    const cached = readCachedProfile(DEFAULT_PROFILE)
    const optimisticStreak = computeStreakUpdate({
      currentStreak: cached.currentStreak,
      longestStreak: cached.longestStreak,
      streakFreezes: cached.streakFreezes,
      lastStudyDate: cached.lastStudyDate,
      todayDate: today
    })
    writeCachedProfile({
      ...cached,
      xpTotal: cached.xpTotal + xpGain,
      todayXp: cached.todayXp + xpGain,
      todayWords:
        cached.todayWords + (delta.wordsReviewed ?? 0) + (delta.wordsLearned ?? 0),
      ...optimisticStreak
    })

    try {
      const userId = await getCurrentUserId()
      const [{ data: existingLog }, { data: existingProf }] = await Promise.all([
        supabase
          .from('daily_activity_logs')
          .select('*')
          .eq('user_id', userId)
          .eq('study_date', today)
          .maybeSingle(),
        supabase
          .from('user_daily_profiles')
          .select('*')
          .eq('user_id', userId)
          .maybeSingle()
      ])

      const nextLog = {
        user_id: userId,
        study_date: today,
        words_reviewed: (existingLog?.words_reviewed ?? 0) + (delta.wordsReviewed ?? 0),
        words_learned: (existingLog?.words_learned ?? 0) + (delta.wordsLearned ?? 0),
        correct_count: (existingLog?.correct_count ?? 0) + (delta.correctCount ?? 0),
        total_count: (existingLog?.total_count ?? 0) + (delta.totalCount ?? 0),
        flashcard_reviews:
          (existingLog?.flashcard_reviews ?? 0) + (delta.flashcardReviews ?? 0),
        completed_sessions:
          (existingLog?.completed_sessions ?? 0) + (delta.completedSessions ?? 0),
        xp_earned: (existingLog?.xp_earned ?? 0) + xpGain,
        updated_at: new Date().toISOString()
      }

      await supabase
        .from('daily_activity_logs')
        .upsert(nextLog, { onConflict: 'user_id,study_date' })

      const streak = computeStreakUpdate({
        currentStreak: existingProf?.current_streak ?? 0,
        longestStreak: existingProf?.longest_streak ?? 0,
        streakFreezes: existingProf?.streak_freezes ?? 1,
        lastStudyDate: existingProf?.last_study_date ?? null,
        todayDate: today
      })

      await supabase.from('user_daily_profiles').upsert(
        {
          user_id: userId,
          daily_goal_words: existingProf?.daily_goal_words ?? cached.dailyGoalWords,
          xp_total: (existingProf?.xp_total ?? 0) + xpGain,
          current_streak: streak.currentStreak,
          longest_streak: streak.longestStreak,
          streak_freezes: streak.streakFreezes,
          last_study_date: streak.lastStudyDate,
          reminder_hour: existingProf?.reminder_hour ?? cached.reminderHour,
          preferred_language: getActiveLanguage(),
          updated_at: new Date().toISOString()
        },
        { onConflict: 'user_id' }
      )
    } catch {
      // Fallback cache already updated above
    }
  }
}

export default dailyProfileService
