import { supabase } from '@/lib/supabase'
import {
  calculateNextSrs,
  scorePronunciation,
  type SrsRating
} from '@/lib/srs-engine'
import { getActiveLanguage, getCurrentUserId } from '@/lib/supabase-helpers'
import dailyProfileService from '@/features/dashboard/daily-profile.service'
import vocabularyService from '@/features/vocabularies/services'
import type { Vocabulary } from '@/features/vocabularies/types'
import type { Answer, Attempt, Question, QuestionType, Session } from './types'

export type PracticeFocusMode = 'smart' | 'quick' | 'due' | 'leech' | 'new'

export interface PracticeStartOptions {
  audioEnabled: boolean
  speakingEnabled?: boolean
  focusMode?: PracticeFocusMode
}

interface PlannedQuestion {
  id: string
  sessionWordId: string
  type: QuestionType
  role: 'assessment' | 'reinforcement'
  prompt: string
  correctAnswer: string
  audioUrl: string | null
  options: string[]
  imageUrl: string | null
  answered?: boolean
  skippedAudio?: boolean
}

const FALLBACK_VI_MEANINGS = [
  'Khái niệm trừu tượng',
  'Trạng thái cân bằng',
  'Sự kiên trì bền bỉ',
  'Cơ hội phát triển',
  'Phương pháp hiệu quả',
  'Mục tiêu dài hạn'
]

const FALLBACK_TERMS: Record<string, string[]> = {
  en: ['resilient', 'clarity', 'momentum', 'harmony', 'insight'],
  ja: ['猫', '水', '食べる', '友達', '日本語'],
  es: ['hola', 'gracias', 'amigo', 'tiempo', 'viaje'],
  it: ['ciao', 'grazie', 'amico', 'tempo', 'viaggio']
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

function buildOptions(
  correct: string,
  pool: string[],
  fallbacks: string[],
  count = 4
): string[] {
  const unique = new Set<string>([correct])
  for (const cand of shuffle(pool)) {
    if (unique.size >= count) break
    if (cand && cand.trim() && cand.trim().toLowerCase() !== correct.trim().toLowerCase()) {
      unique.add(cand.trim())
    }
  }
  for (const fb of shuffle(fallbacks)) {
    if (unique.size >= count) break
    if (fb.toLowerCase() !== correct.trim().toLowerCase()) {
      unique.add(fb)
    }
  }
  return shuffle(Array.from(unique))
}

function makeUuidLike(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

function planQuestionsForWord(
  sessionWordId: string,
  vocab: Vocabulary,
  allVocabs: Vocabulary[],
  options: PracticeStartOptions
): PlannedQuestion[] {
  const primaryMeaning = vocab.meanings[0]
  const meaningVi = primaryMeaning?.meaningVi || 'Chưa có nghĩa'
  const example = primaryMeaning?.examples?.[0]
  const language = vocab.language || getActiveLanguage()

  const allMeanings = allVocabs
    .filter((v) => v.id !== vocab.id)
    .flatMap((v) => v.meanings.map((m) => m.meaningVi))
  const allTerms = allVocabs
    .filter((v) => v.id !== vocab.id)
    .map((v) => v.term)
  const fallbackTerms = FALLBACK_TERMS[language] || FALLBACK_TERMS.en

  const questions: PlannedQuestion[] = []
  const level = vocab.level || 0

  // Question 1: Visual or Meaning Recognition / Listening
  if (vocab.imageUrl) {
    questions.push({
      id: makeUuidLike(),
      sessionWordId,
      type: 'picture_quiz',
      role: 'assessment',
      prompt: `Nhìn hình và chọn từ đúng cho nghĩa "${meaningVi}"`,
      correctAnswer: vocab.term,
      audioUrl: vocab.audioUrl,
      options: buildOptions(vocab.term, allTerms, fallbackTerms),
      imageUrl: vocab.imageUrl,
      answered: false
    })
  } else if (options.audioEnabled && level >= 1 && Math.random() > 0.45) {
    questions.push({
      id: makeUuidLike(),
      sessionWordId,
      type: 'listen_choose',
      role: 'assessment',
      prompt: `Nghe phát âm và chọn từ đúng (${meaningVi})`,
      correctAnswer: vocab.term,
      audioUrl: vocab.audioUrl,
      options: buildOptions(vocab.term, allTerms, fallbackTerms),
      imageUrl: null,
      answered: false
    })
  } else {
    questions.push({
      id: makeUuidLike(),
      sessionWordId,
      type: 'meaning_mcq',
      role: 'assessment',
      prompt: vocab.phoneticReading ? `${vocab.term} (${vocab.phoneticReading})` : vocab.term,
      correctAnswer: meaningVi,
      audioUrl: vocab.audioUrl,
      options: buildOptions(meaningVi, allMeanings, FALLBACK_VI_MEANINGS),
      imageUrl: vocab.imageUrl || null,
      answered: false
    })
  }

  // Question 2: Active Recall Production (Scramble, Cloze, Listen-Type, or Speech Check)
  const hasCloze = Boolean(example?.clozeSentenceEn && example?.clozeAnswer)
  if (options.speakingEnabled && level >= 2 && Math.random() > 0.55) {
    questions.push({
      id: makeUuidLike(),
      sessionWordId,
      type: 'speech_check',
      role: 'assessment',
      prompt: meaningVi,
      correctAnswer: vocab.term,
      audioUrl: vocab.audioUrl,
      options: [],
      imageUrl: vocab.imageUrl || null,
      answered: false
    })
  } else if (hasCloze && example?.clozeSentenceEn && example?.clozeAnswer) {
    questions.push({
      id: makeUuidLike(),
      sessionWordId,
      type: 'fill_blank',
      role: 'assessment',
      prompt: `${example.clozeSentenceEn}${example.sentenceVi ? `\n(${example.sentenceVi})` : ''}`,
      correctAnswer: example.clozeAnswer,
      audioUrl: vocab.audioUrl,
      options: [],
      imageUrl: null,
      answered: false
    })
  } else if (vocab.term.length >= 2 && vocab.term.length <= 16 && level <= 2) {
    questions.push({
      id: makeUuidLike(),
      sessionWordId,
      type: 'word_scramble',
      role: 'assessment',
      prompt: `Ghép chữ tạo thành từ mang nghĩa: "${meaningVi}"`,
      correctAnswer: vocab.term,
      audioUrl: vocab.audioUrl,
      options: [],
      imageUrl: vocab.imageUrl || null,
      answered: false
    })
  } else if (options.audioEnabled) {
    questions.push({
      id: makeUuidLike(),
      sessionWordId,
      type: 'listen_type',
      role: 'assessment',
      prompt: `Nghe và gõ lại từ mang nghĩa: "${meaningVi}"`,
      correctAnswer: vocab.term,
      audioUrl: vocab.audioUrl,
      options: [],
      imageUrl: null,
      answered: false
    })
  } else {
    questions.push({
      id: makeUuidLike(),
      sessionWordId,
      type: 'fill_blank',
      role: 'assessment',
      prompt: `Gõ từ tương ứng với nghĩa: "${meaningVi}"`,
      correctAnswer: vocab.term,
      audioUrl: vocab.audioUrl,
      options: [],
      imageUrl: vocab.imageUrl || null,
      answered: false
    })
  }

  return questions
}

function parsePlan(raw: string | null): PlannedQuestion[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as PlannedQuestion[]) : []
  } catch {
    return []
  }
}

function normalizeAnswerText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
}

function gradeAnswer(q: PlannedQuestion, submitted: string): boolean {
  if (q.type === 'speech_check') {
    const res = scorePronunciation(submitted, q.correctAnswer)
    return res.passed
  }
  return normalizeAnswerText(submitted) === normalizeAnswerText(q.correctAnswer)
}

interface SessionWordDbRow {
  id: string
  vocabulary_id: string
  meaning_id: string | null
  source: string
  level_at_start: number
  position: number
  question_plan: string | null
  is_legacy: boolean
  vocabularies: {
    term: string
    ipa: string | null
    image_url: string | null
    language: string
    mnemonic_note?: string | null
    collocations?: string[] | null
    vocabulary_meanings: { id: string; meaning_vi: string }[]
  } | null
}

function mapSession(row: {
  id: string
  status: 'in_progress' | 'completed' | 'abandoned'
  started_at: string
  finished_at: string | null
  session_words: SessionWordDbRow[]
}): Session {
  const wordsSorted = [...(row.session_words || [])].sort(
    (a, b) => a.position - b.position
  )

  let answeredCount = 0
  let remainingCount = 0

  const mappedWords = wordsSorted.map((sw) => {
    const plan = parsePlan(sw.question_plan)
    for (const q of plan) {
      if (q.answered) answeredCount++
      else remainingCount++
    }
    const meanings = sw.vocabularies?.vocabulary_meanings || []
    const matchedMeaning =
      meanings.find((m) => m.id === sw.meaning_id) || meanings[0]

    return {
      id: sw.id,
      vocabularyId: sw.vocabulary_id,
      meaningId: matchedMeaning?.id ?? sw.meaning_id,
      meaningVi: matchedMeaning?.meaning_vi ?? null,
      isLegacy: sw.is_legacy,
      source: sw.source,
      levelAtStart: sw.level_at_start,
      term: sw.vocabularies?.term || '',
      ipa: sw.vocabularies?.ipa ?? null,
      imageUrl: sw.vocabularies?.image_url ?? null,
      language: sw.vocabularies?.language,
      mnemonicNote: sw.vocabularies?.mnemonic_note ?? null,
      collocations: sw.vocabularies?.collocations ?? []
    }
  })

  return {
    id: row.id,
    status: row.status,
    startedAt: row.started_at,
    finishedAt: row.finished_at,
    answeredCount,
    remainingCount,
    words: mappedWords
  }
}

const practiceService = {
  latest: async (): Promise<Session | null> => {
    const userId = await getCurrentUserId()
    const language = getActiveLanguage()
    const { data, error } = await supabase
      .from('practice_sessions')
      .select(
        `
        id, status, started_at, finished_at,
        session_words (
          id, vocabulary_id, meaning_id, source, level_at_start, position, question_plan, is_legacy,
          vocabularies ( term, ipa, image_url, language, mnemonic_note, collocations, vocabulary_meanings ( id, meaning_vi ) )
        )
      `
      )
      .eq('user_id', userId)
      .eq('language', language)
      .eq('status', 'in_progress')
      .order('started_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (error) throw new Error(error.message)
    if (!data) return null
    return mapSession(
      data as unknown as {
        id: string
        status: 'in_progress' | 'completed' | 'abandoned'
        started_at: string
        finished_at: string | null
        session_words: SessionWordDbRow[]
      }
    )
  },

  attempts: async (id: string): Promise<Attempt[]> => {
    const { data: sessionWords, error: swErr } = await supabase
      .from('session_words')
      .select('id')
      .eq('session_id', id)

    if (swErr) throw new Error(swErr.message)
    const swIds = (sessionWords || []).map((sw) => sw.id)
    if (!swIds.length) return []

    const { data, error } = await supabase
      .from('exercise_attempts')
      .select('id, session_word_id, exercise_type, role, submitted_answer, is_correct, answered_at')
      .in('session_word_id', swIds)
      .order('answered_at', { ascending: true })

    if (error) throw new Error(error.message)

    return (data || []).map((a) => ({
      id: a.id,
      sessionWordId: a.session_word_id,
      type: a.exercise_type as QuestionType,
      role: a.role,
      submittedAnswer: a.submitted_answer,
      isCorrect: a.is_correct,
      answeredAt: a.answered_at
    }))
  },

  skipAudio: async ({
    sessionId,
    questionId
  }: {
    sessionId: string
    questionId: string
  }): Promise<void> => {
    const { data: words, error } = await supabase
      .from('session_words')
      .select('id, question_plan')
      .eq('session_id', sessionId)

    if (error) throw new Error(error.message)
    for (const sw of words || []) {
      const plan = parsePlan(sw.question_plan)
      const target = plan.find((q) => q.id === questionId)
      if (target) {
        target.type = 'meaning_mcq'
        target.skippedAudio = true
        await supabase
          .from('session_words')
          .update({ question_plan: JSON.stringify(plan) })
          .eq('id', sw.id)
        break
      }
    }
  },

  start: async (
    arg: boolean | PracticeStartOptions
  ): Promise<Session> => {
    const options: PracticeStartOptions =
      typeof arg === 'boolean' ? { audioEnabled: arg } : arg
    const userId = await getCurrentUserId()
    const language = getActiveLanguage()
    const focusMode = options.focusMode || 'smart'

    const { items: allVocabs } = await vocabularyService.list({
      language,
      page: 1,
      pageSize: 200
    })

    const active = allVocabs.filter((v) => !v.isSuspended)
    if (!active.length) {
      throw new Error('Kho từ vựng ngôn ngữ này chưa có từ nào để luyện tập.')
    }

    const nowMs = Date.now()
    const due = active.filter(
      (v) => v.level > 0 && (!v.nextReviewAt || Date.parse(v.nextReviewAt) <= nowMs)
    )
    const leeches = active.filter((v) => v.isLeech)
    const fresh = active.filter((v) => v.level === 0)

    let selected: { vocab: Vocabulary; source: 'due_review' | 'new_word' | 'extra_practice' }[]

    if (focusMode === 'quick') {
      selected = [...due, ...fresh]
        .slice(0, 5)
        .map((vocab) => ({
          vocab,
          source: vocab.level > 0 ? ('due_review' as const) : ('new_word' as const)
        }))
    } else if (focusMode === 'due') {
      selected = due.slice(0, 10).map((vocab) => ({ vocab, source: 'due_review' }))
    } else if (focusMode === 'leech') {
      selected = leeches.slice(0, 10).map((vocab) => ({ vocab, source: 'due_review' }))
    } else if (focusMode === 'new') {
      selected = fresh.slice(0, 8).map((vocab) => ({ vocab, source: 'new_word' }))
    } else {
      const duePick = due.slice(0, 7).map((vocab) => ({
        vocab,
        source: 'due_review' as const
      }))
      const freshPick = fresh
        .filter((f) => !duePick.some((d) => d.vocab.id === f.id))
        .slice(0, Math.max(2, 10 - duePick.length))
        .map((vocab) => ({ vocab, source: 'new_word' as const }))
      selected = [...duePick, ...freshPick]
    }

    if (!selected.length) {
      selected = shuffle(active)
        .slice(0, 6)
        .map((vocab) => ({ vocab, source: 'extra_practice' as const }))
    }

    const { data: sessionRow, error: sessErr } = await supabase
      .from('practice_sessions')
      .insert({
        user_id: userId,
        language,
        status: 'in_progress'
      })
      .select('id')
      .single()

    if (sessErr || !sessionRow) {
      throw new Error(sessErr?.message || 'Không thể khởi tạo phiên luyện tập.')
    }

    for (let i = 0; i < selected.length; i++) {
      const { vocab, source } = selected[i]
      const meaningId = vocab.meanings[0]?.id || null
      const { data: swRow, error: swErr } = await supabase
        .from('session_words')
        .insert({
          session_id: sessionRow.id,
          vocabulary_id: vocab.id,
          meaning_id: meaningId,
          source,
          level_at_start: vocab.level || 0,
          position: i + 1,
          is_legacy: false
        })
        .select('id')
        .single()

      if (swErr || !swRow) {
        throw new Error(swErr?.message || 'Không thể lưu danh sách từ của phiên.')
      }

      const plan = planQuestionsForWord(swRow.id, vocab, allVocabs, options)
      await supabase
        .from('session_words')
        .update({ question_plan: JSON.stringify(plan) })
        .eq('id', swRow.id)
    }

    return practiceService.get(sessionRow.id)
  },

  get: async (id: string): Promise<Session> => {
    const userId = await getCurrentUserId()
    const { data, error } = await supabase
      .from('practice_sessions')
      .select(
        `
        id, status, started_at, finished_at,
        session_words (
          id, vocabulary_id, meaning_id, source, level_at_start, position, question_plan, is_legacy,
          vocabularies ( term, ipa, image_url, language, mnemonic_note, collocations, vocabulary_meanings ( id, meaning_vi ) )
        )
      `
      )
      .eq('id', id)
      .eq('user_id', userId)
      .single()

    if (error || !data) {
      throw new Error(error?.message || 'Không tìm thấy phiên luyện tập.')
    }

    return mapSession(
      data as unknown as {
        id: string
        status: 'in_progress' | 'completed' | 'abandoned'
        started_at: string
        finished_at: string | null
        session_words: SessionWordDbRow[]
      }
    )
  },

  next: async (id: string): Promise<Question | null> => {
    const { data: words, error } = await supabase
      .from('session_words')
      .select('id, position, question_plan')
      .eq('session_id', id)
      .order('position', { ascending: true })

    if (error) throw new Error(error.message)

    // First round through assessment questions, then reinforcement
    const pendingQuestions: PlannedQuestion[] = []
    for (const sw of words || []) {
      const plan = parsePlan(sw.question_plan)
      for (const q of plan) {
        if (!q.answered) pendingQuestions.push(q)
      }
    }

    if (!pendingQuestions.length) return null

    const nextQ =
      pendingQuestions.find((q) => q.role === 'assessment') || pendingQuestions[0]

    return {
      id: nextQ.id,
      sessionWordId: nextQ.sessionWordId,
      type: nextQ.type,
      role: nextQ.role,
      prompt: nextQ.prompt,
      audioUrl: nextQ.audioUrl,
      options: nextQ.options,
      imageUrl: nextQ.imageUrl
    }
  },

  answer: async ({
    sessionId,
    questionId,
    answer
  }: {
    sessionId: string
    questionId: string
    answer: string
  }): Promise<Answer> => {
    const { data: words, error } = await supabase
      .from('session_words')
      .select('id, meaning_id, question_plan')
      .eq('session_id', sessionId)

    if (error) throw new Error(error.message)

    for (const sw of words || []) {
      const plan = parsePlan(sw.question_plan)
      const q = plan.find((item) => item.id === questionId)
      if (!q) continue

      const isCorrect = gradeAnswer(q, answer)
      q.answered = true

      if (!isCorrect && q.role === 'assessment') {
        plan.push({
          id: makeUuidLike(),
          sessionWordId: sw.id,
          type: 'meaning_mcq',
          role: 'reinforcement',
          prompt: q.type === 'meaning_mcq' ? q.prompt : `Ôn lại: ${q.correctAnswer}`,
          correctAnswer: q.type === 'meaning_mcq' ? q.correctAnswer : q.correctAnswer,
          audioUrl: q.audioUrl,
          options: q.options.length >= 2 ? q.options : [q.correctAnswer, answer.trim() || '—'],
          imageUrl: q.imageUrl,
          answered: false
        })
      }

      const { data: attemptRow, error: attErr } = await supabase
        .from('exercise_attempts')
        .insert({
          session_word_id: sw.id,
          exercise_type: q.type,
          role: q.role,
          question_snapshot: JSON.stringify({ prompt: q.prompt, type: q.type }),
          submitted_answer: answer,
          is_correct: isCorrect,
          meaning_id: sw.meaning_id
        })
        .select('id')
        .single()

      if (attErr || !attemptRow) {
        throw new Error(attErr?.message || 'Không thể lưu câu trả lời.')
      }

      await supabase
        .from('session_words')
        .update({ question_plan: JSON.stringify(plan) })
        .eq('id', sw.id)

      return {
        attemptId: attemptRow.id,
        isCorrect,
        correctAnswer: q.correctAnswer,
        role: q.role
      }
    }

    throw new Error('Không tìm thấy câu hỏi trong phiên.')
  },

  complete: async (id: string): Promise<Session> => {
    const userId = await getCurrentUserId()
    const now = new Date()
    const nowIso = now.toISOString()

    const { data: sessionWords, error: swErr } = await supabase
      .from('session_words')
      .select(
        `
        id, vocabulary_id, meaning_id, source, level_at_start,
        exercise_attempts ( id, role, is_correct )
      `
      )
      .eq('session_id', id)

    if (swErr) throw new Error(swErr.message)

    let totalAssessments = 0
    let correctAssessments = 0
    let wordsReviewed = 0
    let wordsLearned = 0

    for (const sw of sessionWords || []) {
      const attempts = (
        sw.exercise_attempts as unknown as {
          id: string
          role: string
          is_correct: boolean
        }[]
      ) || []
      const assessments = attempts.filter((a) => a.role === 'assessment')
      const rightCount = assessments.filter((a) => a.is_correct).length
      totalAssessments += assessments.length
      correctAssessments += rightCount

      if (sw.source === 'new_word') wordsLearned++
      else wordsReviewed++

      let rating: SrsRating = 'good'
      if (assessments.length > 0 && rightCount === 0) {
        rating = 'again'
      } else if (assessments.length > 0 && rightCount < assessments.length) {
        rating = 'hard'
      }

      const { data: existing } = await supabase
        .from('learning_progress')
        .select('level, ease_factor, interval_hours, reps, lapses, first_learned_at')
        .eq('vocabulary_id', sw.vocabulary_id)
        .maybeSingle()

      const next = calculateNextSrs(
        {
          level: existing?.level ?? sw.level_at_start ?? 0,
          easeFactor: Number(existing?.ease_factor ?? 2.5),
          intervalHours: existing?.interval_hours ?? 0,
          reps: existing?.reps ?? 0,
          lapses: existing?.lapses ?? 0
        },
        rating,
        now
      )

      await supabase.from('learning_progress').upsert(
        {
          vocabulary_id: sw.vocabulary_id,
          user_id: userId,
          meaning_id: sw.meaning_id,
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
    }

    const { error: updErr } = await supabase
      .from('practice_sessions')
      .update({ status: 'completed', finished_at: nowIso })
      .eq('id', id)
      .eq('user_id', userId)

    if (updErr) throw new Error(updErr.message)

    const xpEarned = 25 + correctAssessments * 10
    await dailyProfileService.recordStudyActivity({
      wordsReviewed,
      wordsLearned,
      correctCount: correctAssessments,
      totalCount: totalAssessments,
      completedSessions: 1,
      xpDelta: xpEarned
    })

    return practiceService.get(id)
  },

  abandon: async (id: string): Promise<Session> => {
    const userId = await getCurrentUserId()
    const { error } = await supabase
      .from('practice_sessions')
      .update({ status: 'abandoned', finished_at: new Date().toISOString() })
      .eq('id', id)
      .eq('user_id', userId)

    if (error) throw new Error(error.message)
    return practiceService.get(id)
  }
}

export default practiceService
