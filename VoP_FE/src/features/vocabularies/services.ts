import { supabase } from '@/lib/supabase'
import { isLeech } from '@/lib/srs-engine'
import { getActiveLanguage, getCurrentUserId } from '@/lib/supabase-helpers'
import type { Page } from '@/types/api.type'
import type { Vocabulary, VocabularyFilters, VocabularyInput } from './types'

interface DbExampleRow {
  id: string
  sentence_en: string
  sentence_vi: string | null
  cloze_sentence_en: string | null
  cloze_answer: string | null
}

interface DbMeaningRow {
  id: string
  meaning_vi: string
  part_of_speech: string | null
  ipa_override: string | null
  display_order: number
  deleted_at: string | null
  vocabulary_examples?: DbExampleRow[]
}

interface DbProgressRow {
  level: number
  next_review_at: string | null
  is_suspended: boolean
  lapses?: number | null
  ease_factor?: number | null
}

interface DbVocabularyRow {
  id: string
  user_id: string | null
  language: string
  phonetic_reading: string | null
  script_type: string | null
  image_url: string | null
  mnemonic_note?: string | null
  collocations?: string[] | null
  word_family?: string[] | null
  term: string
  normalized_term: string
  ipa: string | null
  audio_url: string | null
  is_suspended: boolean
  created_at: string
  updated_at: string
  deleted_at: string | null
  vocabulary_meanings?: DbMeaningRow[]
  learning_progress?: DbProgressRow | DbProgressRow[] | null
}

function mapVocabularyRow(row: DbVocabularyRow): Vocabulary {
  const progressRaw = Array.isArray(row.learning_progress)
    ? row.learning_progress[0]
    : row.learning_progress

  const level = progressRaw?.level ?? 0
  const nextReviewAt = progressRaw?.next_review_at ?? null
  const isSuspended = progressRaw?.is_suspended ?? row.is_suspended ?? false
  const lapses = progressRaw?.lapses ?? 0
  const easeFactor = Number(progressRaw?.ease_factor ?? 2.5)

  const meanings = (row.vocabulary_meanings || [])
    .filter((m) => !m.deleted_at)
    .sort((a, b) => (a.display_order ?? 1) - (b.display_order ?? 1))
    .map((m) => ({
      id: m.id,
      meaningVi: m.meaning_vi,
      partOfSpeech: m.part_of_speech,
      ipaOverride: m.ipa_override,
      level,
      nextReviewAt,
      examples: (m.vocabulary_examples || []).map((ex) => ({
        id: ex.id,
        sentenceEn: ex.sentence_en,
        sentenceVi: ex.sentence_vi,
        clozeSentenceEn: ex.cloze_sentence_en,
        clozeAnswer: ex.cloze_answer,
        clozeConfirmed: Boolean(ex.cloze_sentence_en && ex.cloze_answer)
      }))
    }))

  return {
    id: row.id,
    term: row.term,
    language: row.language || 'en',
    phoneticReading: row.phonetic_reading,
    scriptType: row.script_type,
    ipa: row.ipa,
    audioUrl: row.audio_url,
    imageUrl: row.image_url,
    mnemonicNote: row.mnemonic_note ?? null,
    collocations: row.collocations ?? [],
    wordFamily: row.word_family ?? [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    meanings,
    level,
    nextReviewAt,
    isSuspended,
    lapses,
    easeFactor,
    isLeech: isLeech(lapses)
  }
}

async function fetchAllUserVocabularies(
  language?: string,
  signal?: AbortSignal
): Promise<Vocabulary[]> {
  const userId = await getCurrentUserId()
  let query = supabase
    .from('vocabularies')
    .select(
      `
      id, user_id, language, phonetic_reading, script_type, image_url,
      mnemonic_note, collocations, word_family,
      term, normalized_term, ipa, audio_url, is_suspended, created_at, updated_at, deleted_at,
      vocabulary_meanings (
        id, meaning_vi, part_of_speech, ipa_override, display_order, deleted_at,
        vocabulary_examples ( id, sentence_en, sentence_vi, cloze_sentence_en, cloze_answer )
      ),
      learning_progress ( level, next_review_at, is_suspended, lapses, ease_factor )
    `
    )
    .eq('user_id', userId)
    .is('deleted_at', null)

  if (language) {
    query = query.eq('language', language)
  }
  if (signal) {
    query = query.abortSignal(signal)
  }

  const { data, error } = await query.order('created_at', { ascending: false })
  if (error) {
    throw new Error(error.message)
  }

  return ((data || []) as unknown as DbVocabularyRow[]).map(mapVocabularyRow)
}

async function insertMeaningsAndExamples(
  vocabularyId: string,
  meanings: VocabularyInput['meanings']
): Promise<string | null> {
  let firstMeaningId: string | null = null

  for (let i = 0; i < meanings.length; i++) {
    const m = meanings[i]
    const { data: insertedMeaning, error: mErr } = await supabase
      .from('vocabulary_meanings')
      .insert({
        vocabulary_id: vocabularyId,
        meaning_vi: m.meaningVi.trim(),
        part_of_speech: m.partOfSpeech || null,
        ipa_override: m.ipaOverride || null,
        display_order: i + 1
      })
      .select('id')
      .single()

    if (mErr || !insertedMeaning) {
      throw new Error(mErr?.message || 'Không thể lưu nghĩa từ vựng.')
    }

    if (!firstMeaningId) {
      firstMeaningId = insertedMeaning.id
    }

    const validExamples = (m.examples || []).filter((ex) => ex.sentenceEn?.trim())
    if (validExamples.length > 0) {
      const { error: exErr } = await supabase.from('vocabulary_examples').insert(
        validExamples.map((ex) => ({
          meaning_id: insertedMeaning.id,
          sentence_en: ex.sentenceEn.trim(),
          sentence_vi: ex.sentenceVi?.trim() || null,
          cloze_sentence_en: ex.clozeSentenceEn?.trim() || null,
          cloze_answer: ex.clozeAnswer?.trim() || null
        }))
      )
      if (exErr) {
        throw new Error(exErr.message)
      }
    }
  }

  return firstMeaningId
}

const vocabularyService = {
  list: async (params: VocabularyFilters, signal?: AbortSignal): Promise<Page<Vocabulary>> => {
    const language = params.language || getActiveLanguage()
    const all = await fetchAllUserVocabularies(language, signal)
    const nowMs = Date.now()

    let filtered = all

    if (params.exactTerm) {
      const exact = params.exactTerm.trim().toLowerCase()
      filtered = filtered.filter((v) => v.term.trim().toLowerCase() === exact)
    }

    if (params.search?.trim()) {
      const q = params.search.trim().toLowerCase()
      filtered = filtered.filter(
        (v) =>
          v.term.toLowerCase().includes(q) ||
          (v.phoneticReading || '').toLowerCase().includes(q) ||
          v.meanings.some((m) => m.meaningVi.toLowerCase().includes(q))
      )
    }

    if (params.level !== undefined) {
      filtered = filtered.filter((v) => v.level === params.level)
    }

    if (params.dueOnly) {
      filtered = filtered.filter(
        (v) =>
          !v.isSuspended &&
          v.level > 0 &&
          (!v.nextReviewAt || Date.parse(v.nextReviewAt) <= nowMs)
      )
    }

    if (params.leechOnly) {
      filtered = filtered.filter((v) => v.isLeech)
    }

    if (params.sort === 'alpha') {
      filtered.sort((a, b) => a.term.localeCompare(b.term))
    } else if (params.sort === 'level') {
      filtered.sort((a, b) => a.level - b.level || a.term.localeCompare(b.term))
    } else {
      filtered.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    }

    const pageSize = Math.max(1, params.pageSize ?? 20)
    const page = Math.max(1, params.page ?? 1)
    const start = (page - 1) * pageSize
    const items = filtered.slice(start, start + pageSize)

    return {
      items,
      pageNumber: page,
      pageSize,
      totalItems: filtered.length
    }
  },

  get: async (id: string, signal?: AbortSignal): Promise<Vocabulary> => {
    const userId = await getCurrentUserId()
    let query = supabase
      .from('vocabularies')
      .select(
        `
        id, user_id, language, phonetic_reading, script_type, image_url,
        mnemonic_note, collocations, word_family,
        term, normalized_term, ipa, audio_url, is_suspended, created_at, updated_at, deleted_at,
        vocabulary_meanings (
          id, meaning_vi, part_of_speech, ipa_override, display_order, deleted_at,
          vocabulary_examples ( id, sentence_en, sentence_vi, cloze_sentence_en, cloze_answer )
        ),
        learning_progress ( level, next_review_at, is_suspended, lapses, ease_factor )
      `
      )
      .eq('id', id)
      .eq('user_id', userId)
      .is('deleted_at', null)

    if (signal) {
      query = query.abortSignal(signal)
    }

    const { data, error } = await query.single()
    if (error || !data) {
      throw new Error(error?.message || 'Không tìm thấy từ vựng.')
    }

    return mapVocabularyRow(data as unknown as DbVocabularyRow)
  },

  save: async ({
    id,
    data,
    append
  }: {
    id?: string
    data: VocabularyInput
    append?: boolean
  }): Promise<Vocabulary> => {
    const userId = await getCurrentUserId()
    const language = data.language || getActiveLanguage()
    const cleanTerm = data.term.trim()
    const normalizedTerm = cleanTerm.toLowerCase()
    const nowIso = new Date().toISOString()

    if (id) {
      const { error: updErr } = await supabase
        .from('vocabularies')
        .update({
          term: cleanTerm,
          normalized_term: normalizedTerm,
          language,
          phonetic_reading: data.phoneticReading?.trim() || null,
          script_type: data.scriptType?.trim() || null,
          ipa: data.ipa?.trim() || null,
          audio_url: data.audioUrl?.trim() || null,
          image_url: data.imageUrl?.trim() || null,
          mnemonic_note: data.mnemonicNote?.trim() || null,
          collocations: data.collocations ?? [],
          word_family: data.wordFamily ?? [],
          updated_at: nowIso
        })
        .eq('id', id)
        .eq('user_id', userId)

      if (updErr) throw new Error(updErr.message)

      // Replace meanings cleanly on edit
      await supabase.from('vocabulary_meanings').delete().eq('vocabulary_id', id)
      const firstMeaningId = await insertMeaningsAndExamples(id, data.meanings)

      if (firstMeaningId) {
        await supabase
          .from('learning_progress')
          .update({ meaning_id: firstMeaningId, updated_at: nowIso })
          .eq('vocabulary_id', id)
      }

      return vocabularyService.get(id)
    }

    // Check existing normalized term + language for this user
    const { data: existing } = await supabase
      .from('vocabularies')
      .select('id')
      .eq('user_id', userId)
      .eq('language', language)
      .eq('normalized_term', normalizedTerm)
      .is('deleted_at', null)
      .maybeSingle()

    if (existing) {
      if (append) {
        await insertMeaningsAndExamples(existing.id, data.meanings)
        return vocabularyService.get(existing.id)
      }
      throw new Error(`Từ "${cleanTerm}" đã tồn tại trong kho từ vựng của bạn.`)
    }

    const { data: insertedVocab, error: insErr } = await supabase
      .from('vocabularies')
      .insert({
        user_id: userId,
        language,
        term: cleanTerm,
        normalized_term: normalizedTerm,
        phonetic_reading: data.phoneticReading?.trim() || null,
        script_type: data.scriptType?.trim() || null,
        ipa: data.ipa?.trim() || null,
        audio_url: data.audioUrl?.trim() || null,
        image_url: data.imageUrl?.trim() || null,
        mnemonic_note: data.mnemonicNote?.trim() || null,
        collocations: data.collocations ?? [],
        word_family: data.wordFamily ?? []
      })
      .select('id')
      .single()

    if (insErr || !insertedVocab) {
      throw new Error(insErr?.message || 'Không thể thêm từ vựng mới.')
    }

    const firstMeaningId = await insertMeaningsAndExamples(insertedVocab.id, data.meanings)

    const { error: progErr } = await supabase.from('learning_progress').upsert(
      {
        vocabulary_id: insertedVocab.id,
        user_id: userId,
        meaning_id: firstMeaningId,
        level: 0,
        ease_factor: 2.5,
        interval_hours: 0,
        reps: 0,
        lapses: 0,
        is_suspended: false,
        updated_at: nowIso
      },
      { onConflict: 'vocabulary_id' }
    )
    if (progErr) throw new Error(progErr.message)

    return vocabularyService.get(insertedVocab.id)
  },

  saveMany: async (
    items: VocabularyInput[]
  ): Promise<{ added: number; skipped: number }> => {
    let added = 0
    let skipped = 0
    for (const item of items) {
      try {
        await vocabularyService.save({ data: item })
        added++
      } catch (err) {
        const msg = err instanceof Error ? err.message : ''
        if (msg.includes('đã tồn tại')) {
          skipped++
        } else {
          skipped++
        }
      }
    }
    return { added, skipped }
  },

  delete: async (id: string): Promise<void> => {
    const userId = await getCurrentUserId()
    const { error } = await supabase
      .from('vocabularies')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', id)
      .eq('user_id', userId)

    if (error) throw new Error(error.message)
  }
}

export default vocabularyService
