import type { TargetLanguage } from '@/lib/zustand/language.store'
import { STARTER_DECKS } from '@/features/vocabularies/data/starter-decks'
import type { VocabularyInput } from '@/features/vocabularies/types'

export interface EnrichedSense {
  id: string
  partOfSpeech: string | null
  meaningVi: string
  definitionSrc?: string | null
  examples: string[]
}

export interface EnrichedWordResult {
  term: string
  language: TargetLanguage
  ipa: string | null
  phoneticReading: string | null
  audioUrl: string | null
  imageUrl: string | null
  senses: EnrichedSense[]
}

async function fetchWithTimeout(
  url: string,
  timeoutMs = 4000,
  signal?: AbortSignal
): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  const forwardAbort = () => controller.abort()
  signal?.addEventListener('abort', forwardAbort)

  try {
    return await fetch(url, { signal: controller.signal })
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', forwardAbort)
  }
}

async function translateToVietnamese(
  text: string,
  fromLang: TargetLanguage,
  signal?: AbortSignal
): Promise<string | null> {
  const clean = text.trim()
  if (!clean) return null
  try {
    const res = await fetchWithTimeout(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(clean)}&langpair=${fromLang}|vi`,
      3800,
      signal
    )
    if (!res.ok) return null
    const json = (await res.json()) as {
      responseData?: { translatedText?: string }
      matches?: { translation?: string }[]
    }
    const main = json.responseData?.translatedText?.trim()
    if (main && main.toLowerCase() !== clean.toLowerCase()) {
      return main
    }
    const match = json.matches?.[0]?.translation?.trim()
    return match || null
  } catch {
    return null
  }
}

function starterMatches(
  query: string,
  language: TargetLanguage
): VocabularyInput[] {
  const q = query.trim().toLowerCase()
  if (!q) return []
  const list = STARTER_DECKS[language] || []
  return list.filter(
    (item) =>
      item.term.toLowerCase().includes(q) ||
      (item.phoneticReading || '').toLowerCase().includes(q) ||
      item.meanings.some((m) => m.meaningVi.toLowerCase().includes(q))
  )
}

/** Search curated starter words plus online public dictionary APIs for instant enrichment. */
export async function lookupWordOnline(
  term: string,
  language: TargetLanguage,
  signal?: AbortSignal
): Promise<EnrichedWordResult[]> {
  const clean = term.trim()
  if (!clean) return []

  const results: EnrichedWordResult[] = []

  // 1. Curated local starter hits first (instant)
  for (const item of starterMatches(clean, language)) {
    results.push({
      term: item.term,
      language,
      ipa: item.ipa,
      phoneticReading: item.phoneticReading || null,
      audioUrl: item.audioUrl,
      imageUrl: item.imageUrl || null,
      senses: item.meanings.map((m, i) => ({
        id: `local-${item.term}-${i}`,
        partOfSpeech: m.partOfSpeech,
        meaningVi: m.meaningVi,
        examples: m.examples.map((e) => e.sentenceEn)
      }))
    })
  }

  // Avoid duplicate network fetch if exact term already matched locally
  const exactLocal = results.some(
    (r) => r.term.toLowerCase() === clean.toLowerCase()
  )
  if (exactLocal) {
    return results
  }

  // 2. Language-specific public API enrichment
  if (language === 'en') {
    const [dictRes, viDirect] = await Promise.all([
      fetchWithTimeout(
        `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(clean)}`,
        4000,
        signal
      )
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
      translateToVietnamese(clean, 'en', signal)
    ])

    if (Array.isArray(dictRes) && dictRes[0]) {
      const entry = dictRes[0] as {
        word?: string
        phonetic?: string
        phonetics?: { text?: string; audio?: string }[]
        meanings?: {
          partOfSpeech?: string
          definitions?: { definition?: string; example?: string }[]
        }[]
      }

      const ipa =
        entry.phonetic ||
        entry.phonetics?.find((p) => p.text)?.text ||
        null
      const audioUrl =
        entry.phonetics?.find((p) => p.audio && p.audio.startsWith('http'))
          ?.audio || null

      const senses: EnrichedSense[] = []
      let idx = 0
      for (const m of entry.meanings || []) {
        const defs = (m.definitions || []).slice(0, 2)
        for (const d of defs) {
          const defText = d.definition?.trim() || ''
          const translated =
            idx === 0 && viDirect
              ? viDirect
              : (await translateToVietnamese(defText, 'en', signal)) ||
                viDirect ||
                defText
          senses.push({
            id: `en-${idx++}`,
            partOfSpeech: m.partOfSpeech || null,
            meaningVi: translated,
            definitionSrc: defText || null,
            examples: d.example ? [d.example] : []
          })
          if (senses.length >= 4) break
        }
        if (senses.length >= 4) break
      }

      if (senses.length > 0) {
        results.push({
          term: entry.word || clean,
          language: 'en',
          ipa,
          phoneticReading: null,
          audioUrl,
          imageUrl: null,
          senses
        })
        return results
      }
    }

    if (viDirect) {
      results.push({
        term: clean,
        language: 'en',
        ipa: null,
        phoneticReading: null,
        audioUrl: null,
        imageUrl: null,
        senses: [
          {
            id: 'en-translate-0',
            partOfSpeech: null,
            meaningVi: viDirect,
            examples: []
          }
        ]
      })
    }
    return results
  }

  // Japanese, Spanish, Italian: MyMemory translation + Wiktionary REST definition if available
  const [viMeaning, wikiRes] = await Promise.all([
    translateToVietnamese(clean, language, signal),
    fetchWithTimeout(
      `https://${language}.wiktionary.org/api/rest_v1/page/definition/${encodeURIComponent(clean)}`,
      3500,
      signal
    )
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)
  ])

  const senses: EnrichedSense[] = []
  if (viMeaning) {
    senses.push({
      id: `${language}-vi-0`,
      partOfSpeech: null,
      meaningVi: viMeaning,
      examples: []
    })
  }

  if (wikiRes && typeof wikiRes === 'object') {
    const bucket = (wikiRes as Record<string, { partOfSpeech?: string; definitions?: { definition?: string }[] }[]>)[language]
    if (Array.isArray(bucket)) {
      for (let i = 0; i < Math.min(2, bucket.length); i++) {
        const rawDef = bucket[i]?.definitions?.[0]?.definition
          ?.replace(/<[^>]+>/g, '')
          .trim()
        if (rawDef) {
          const translated = await translateToVietnamese(rawDef, language, signal)
          senses.push({
            id: `${language}-wiki-${i}`,
            partOfSpeech: bucket[i].partOfSpeech || null,
            meaningVi: translated || rawDef,
            definitionSrc: rawDef,
            examples: []
          })
        }
      }
    }
  }

  if (senses.length > 0) {
    results.push({
      term: clean,
      language,
      ipa: null,
      phoneticReading: null,
      audioUrl: null,
      imageUrl: null,
      senses
    })
  }

  return results
}
