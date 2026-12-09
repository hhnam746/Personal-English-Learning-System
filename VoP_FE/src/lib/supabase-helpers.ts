import { supabase, isSupabaseConfigured } from './supabase'
import { useLanguageStore, type TargetLanguage } from './zustand/language.store'
import { calculateNextSrs, normalizeToSrsRating, type SrsRating } from './srs-engine'

const OFFLINE_QUEUE_KEY = 'vop_offline_queue_v1'
const LOCAL_PROFILE_CACHE_KEY = 'vop_daily_profile_cache_v1'

export interface OfflineFlashcardMutation {
  type: 'flashcard_rate'
  id: string
  meaningId?: string
  rating: SrsRating | 'remembered' | 'forgotten'
  updateSrs?: boolean
  createdAt: string
}

export async function getCurrentUserId(): Promise<string> {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase chưa được cấu hình.')
  }
  const { data: sessionData } = await supabase.auth.getSession()
  if (sessionData.session?.user?.id) {
    return sessionData.session.user.id
  }
  const { data: userData, error } = await supabase.auth.getUser()
  if (error || !userData.user?.id) {
    throw new Error('Bạn cần đăng nhập để đồng bộ dữ liệu học tập.')
  }
  return userData.user.id
}

export function getActiveLanguage(): TargetLanguage {
  return useLanguageStore.getState().currentLanguage || 'en'
}

/** Return YYYY-MM-DD in the user's local calendar. */
export function localDateString(date: Date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** Generate N recent local YYYY-MM-DD dates ordered ascending (oldest -> today). */
export function recentLocalDates(days: number, now: Date = new Date()): string[] {
  const result: string[] = []
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now)
    d.setDate(now.getDate() - i)
    result.push(localDateString(d))
  }
  return result
}

export function readCachedProfile<T>(fallback: T): T {
  try {
    const raw = localStorage.getItem(LOCAL_PROFILE_CACHE_KEY)
    if (!raw) return fallback
    return { ...fallback, ...(JSON.parse(raw) as Partial<T>) }
  } catch {
    return fallback
  }
}

export function writeCachedProfile<T>(value: T): void {
  try {
    localStorage.setItem(LOCAL_PROFILE_CACHE_KEY, JSON.stringify(value))
  } catch {
    // Ignore storage quota errors
  }
}

export function enqueueOfflineMutation(item: OfflineFlashcardMutation): void {
  try {
    const raw = localStorage.getItem(OFFLINE_QUEUE_KEY)
    const queue: OfflineFlashcardMutation[] = raw ? JSON.parse(raw) : []
    queue.push(item)
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue.slice(-100)))
  } catch {
    // Ignore storage quota errors
  }
}

let flushing = false

/** Replay queued offline mutations when connectivity returns. */
export async function flushOfflineQueue(): Promise<number> {
  if (flushing || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return 0
  }
  let queue: OfflineFlashcardMutation[]
  try {
    const raw = localStorage.getItem(OFFLINE_QUEUE_KEY)
    queue = raw ? JSON.parse(raw) : []
  } catch {
    return 0
  }
  if (!queue.length) return 0

  flushing = true
  const remaining: OfflineFlashcardMutation[] = []
  let synced = 0

  try {
    const userId = await getCurrentUserId()
    for (const item of queue) {
      try {
        if (item.type === 'flashcard_rate') {
          const srsRating = normalizeToSrsRating(item.rating)
          const legacyRating =
            srsRating === 'again' || srsRating === 'hard' ? 'forgotten' : 'remembered'

          await supabase.from('flashcard_reviews').insert({
            user_id: userId,
            vocabulary_id: item.id,
            meaning_id: item.meaningId || null,
            rating: legacyRating,
            reviewed_at: item.createdAt
          })

          if (item.updateSrs !== false) {
            const { data: existing } = await supabase
              .from('learning_progress')
              .select('level, ease_factor, interval_hours, reps, lapses, first_learned_at')
              .eq('vocabulary_id', item.id)
              .maybeSingle()

            const next = calculateNextSrs(
              {
                level: existing?.level ?? 0,
                easeFactor: Number(existing?.ease_factor ?? 2.5),
                intervalHours: existing?.interval_hours ?? 0,
                reps: existing?.reps ?? 0,
                lapses: existing?.lapses ?? 0
              },
              srsRating,
              new Date(item.createdAt)
            )

            await supabase.from('learning_progress').upsert(
              {
                vocabulary_id: item.id,
                user_id: userId,
                meaning_id: item.meaningId || null,
                level: next.level,
                ease_factor: next.easeFactor,
                interval_hours: next.intervalHours,
                reps: next.reps,
                lapses: next.lapses,
                first_learned_at: existing?.first_learned_at || item.createdAt,
                last_reviewed_at: item.createdAt,
                next_review_at: next.nextReviewAt,
                updated_at: new Date().toISOString()
              },
              { onConflict: 'vocabulary_id' }
            )
          }
          synced++
        }
      } catch {
        remaining.push(item)
      }
    }
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(remaining))
  } catch {
    // Still unauthenticated or offline
  } finally {
    flushing = false
  }

  return synced
}
