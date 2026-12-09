import type { VocabularyInput } from '../types.ts'
import type { TargetLanguage } from '../../../lib/zustand/language.store.ts'
import { EN_COURSES, type CourseDeck, type CefrLevelTag } from './courses/en-courses.ts'
import { JA_COURSES } from './courses/ja-courses.ts'
import { ES_COURSES } from './courses/es-courses.ts'
import { IT_COURSES } from './courses/it-courses.ts'

export type { CefrLevelTag }
export type TopicDeck = CourseDeck

export const TOPIC_DECKS: Record<TargetLanguage, TopicDeck[]> = {
  en: EN_COURSES,
  ja: JA_COURSES,
  es: ES_COURSES,
  it: IT_COURSES
}

export const STARTER_DECKS: Record<TargetLanguage, VocabularyInput[]> = {
  en: EN_COURSES[0]?.items.slice(0, 8) || [],
  ja: JA_COURSES[0]?.items.slice(0, 8) || [],
  es: ES_COURSES[0]?.items.slice(0, 8) || [],
  it: IT_COURSES[0]?.items.slice(0, 8) || []
}
