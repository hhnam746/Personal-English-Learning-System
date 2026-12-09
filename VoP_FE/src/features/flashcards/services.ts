import { supabase } from '@/lib/supabase'
import {
  calculateNextSrs,
  normalizeToSrsRating,
  type SrsRating
} from '@/lib/srs-engine'
import {
  enqueueOfflineMutation,
  getActiveLanguage,
  getCurrentUserId
} from '@/lib/supabase-helpers'
import dailyProfileService from '@/features/dashboard/daily-profile.service'
import vocabularyService from '@/features/vocabularies/services'
import type { Page } from '@/types/api.type'
import type { Vocabulary } from '@/features/vocabularies/types'

export type Rating = SrsRating | 'remembered' | 'forgotten'

export interface FlashcardRatePayload {
  id: string
  meaningId?: string
  rating: Rating
  updateSrs?: boolean
}

const flashcardService = {
  list: async (
    page: number,
    level: number | undefined,
    signal?: AbortSignal
  ): Promise<Page<Vocabulary>> => {
    const language = getActiveLanguage()
    return vocabularyService.list(
      {
        language,
        level,
        sort: 'level',
        page,
        pageSize: 1
      },
      signal
    )
  },

  rate: async ({ id, meaningId, rating, updateSrs = true }: FlashcardRatePayload) => {
    const now = new Date()
    const nowIso = now.toISOString()
    const srsRating = normalizeToSrsRating(rating)
    const legacyRating =
      srsRating === 'again' || srsRating === 'hard' ? 'forgotten' : 'remembered'

    try {
      const userId = await getCurrentUserId()

      const { error: revErr } = await supabase.from('flashcard_reviews').insert({
        user_id: userId,
        vocabulary_id: id,
        meaning_id: meaningId || null,
        rating: legacyRating,
        reviewed_at: nowIso
      })
      if (revErr) throw new Error(revErr.message)

      if (updateSrs) {
        const { data: existing } = await supabase
          .from('learning_progress')
          .select('level, ease_factor, interval_hours, reps, lapses, first_learned_at')
          .eq('vocabulary_id', id)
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
          now
        )

        const { error: progErr } = await supabase.from('learning_progress').upsert(
          {
            vocabulary_id: id,
            user_id: userId,
            meaning_id: meaningId || null,
            level: next.level,
            ease_factor: next.easeFactor,
            interval_hours: next.intervalHours,
            reps: next.reps,
            lapses: next.lapses,
            first_learned_at: existing?.first_learned_at || nowIso,
            last_reviewed_at: nowIso,
            next_review_at: next.nextReviewAt,
            updated_at: nowIso
          },
          { onConflict: 'vocabulary_id' }
        )
        if (progErr) throw new Error(progErr.message)
      }

      await dailyProfileService.recordStudyActivity({
        flashcardReviews: 1,
        wordsReviewed: updateSrs ? 1 : 0,
        xpDelta: srsRating === 'again' ? 2 : srsRating === 'easy' ? 8 : 5
      })
    } catch (err) {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        enqueueOfflineMutation({
          type: 'flashcard_rate',
          id,
          meaningId,
          rating,
          updateSrs,
          createdAt: nowIso
        })
        return
      }
      throw err
    }
  }
}

export default flashcardService
