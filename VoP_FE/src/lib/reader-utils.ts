export interface ReaderVocabRef {
  id: string
  term: string
  level: number
  meaningVi: string
  mnemonicNote?: string | null
  collocations?: string[]
}

export interface ReaderToken {
  text: string
  isWord: boolean
  normalized: string
  match?: ReaderVocabRef
  sentence: string
}

export interface ReaderCoverage {
  totalWords: number
  knownWords: number
  masteredWords: number
  coveragePercent: number
}

const LATIN_WORD_RE = /[\p{L}\p{M}]+(?:['’-][\p{L}\p{M}]+)*/gu
const CJK_RUN_RE = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff]+/gu

function findVocabularyMatch(
  rawWord: string,
  vocabMap: Map<string, ReaderVocabRef>,
  language: string
): ReaderVocabRef | undefined {
  const norm = rawWord.trim().toLowerCase()
  if (!norm) return undefined
  const direct = vocabMap.get(norm)
  if (direct) return direct

  if (language === 'en') {
    const candidates: string[] = []
    if (norm.endsWith('ies') && norm.length > 4) {
      candidates.push(`${norm.slice(0, -3)}y`)
    }
    if (norm.endsWith('es') && norm.length > 3) {
      candidates.push(norm.slice(0, -2))
    }
    if (norm.endsWith('s') && norm.length > 2) {
      candidates.push(norm.slice(0, -1))
    }
    if (norm.endsWith('ing') && norm.length > 4) {
      const stem = norm.slice(0, -3)
      candidates.push(stem, `${stem}e`)
    }
    if (norm.endsWith('ed') && norm.length > 3) {
      const stem = norm.slice(0, -2)
      candidates.push(stem, `${stem}e`)
    }
    if (norm.endsWith('ly') && norm.length > 4) {
      candidates.push(norm.slice(0, -2))
    }
    for (const c of candidates) {
      const hit = vocabMap.get(c)
      if (hit) return hit
    }
  }
  return undefined
}

/** Split text into sentence chunks preserving punctuation for contextual mining. */
export function splitIntoSentences(text: string): string[] {
  const raw = text.match(/[^.!?。！？\n]+[.!?。！？]?/g) || []
  return raw.map((s) => s.trim()).filter(Boolean)
}

/**
 * Tokenize passage text into interactive tokens matched against saved user vocabulary.
 * Supports Latin inflections (en/es/it) and longest-prefix matching for Japanese scripts.
 */
export function tokenizeForReader(
  text: string,
  vocabs: ReaderVocabRef[],
  language: string
): ReaderToken[] {
  const vocabMap = new Map<string, ReaderVocabRef>()
  const sortedTerms: ReaderVocabRef[] = []

  for (const v of vocabs) {
    const norm = v.term.trim().toLowerCase()
    if (!norm) continue
    vocabMap.set(norm, v)
    sortedTerms.push(v)
  }
  sortedTerms.sort((a, b) => b.term.length - a.term.length)

  const tokens: ReaderToken[] = []
  const sentenceSegments = text.match(/[^.!?。！？\n]+[.!?。！？\n]*/g) || [text]

  for (const segment of sentenceSegments) {
    const cleanSentence = segment.trim()
    if (!segment) continue

    if (language === 'ja') {
      let cursor = 0
      while (cursor < segment.length) {
        const slice = segment.slice(cursor)
        const matchedVocab = sortedTerms.find((v) =>
          slice.startsWith(v.term)
        )
        if (matchedVocab) {
          tokens.push({
            text: matchedVocab.term,
            isWord: true,
            normalized: matchedVocab.term.toLowerCase(),
            match: matchedVocab,
            sentence: cleanSentence
          })
          cursor += matchedVocab.term.length
          continue
        }

        CJK_RUN_RE.lastIndex = 0
        const cjkMatch = CJK_RUN_RE.exec(slice)
        if (cjkMatch && cjkMatch.index === 0) {
          // Break unknown Japanese runs into single characters/chunks for tapping
          const ch = slice[0]
          tokens.push({
            text: ch,
            isWord: true,
            normalized: ch,
            sentence: cleanSentence
          })
          cursor += 1
          continue
        }

        tokens.push({
          text: segment[cursor],
          isWord: false,
          normalized: '',
          sentence: cleanSentence
        })
        cursor += 1
      }
      continue
    }

    // Latin scripts (en, es, it)
    let lastIndex = 0
    LATIN_WORD_RE.lastIndex = 0
    let m: RegExpExecArray | null
    while ((m = LATIN_WORD_RE.exec(segment)) !== null) {
      if (m.index > lastIndex) {
        tokens.push({
          text: segment.slice(lastIndex, m.index),
          isWord: false,
          normalized: '',
          sentence: cleanSentence
        })
      }
      const wordText = m[0]
      tokens.push({
        text: wordText,
        isWord: true,
        normalized: wordText.toLowerCase(),
        match: findVocabularyMatch(wordText, vocabMap, language),
        sentence: cleanSentence
      })
      lastIndex = m.index + wordText.length
    }
    if (lastIndex < segment.length) {
      tokens.push({
        text: segment.slice(lastIndex),
        isWord: false,
        normalized: '',
        sentence: cleanSentence
      })
    }
  }

  return tokens
}

/** Calculate lexical comprehension coverage for the tokenized passage. */
export function computeReaderCoverage(tokens: ReaderToken[]): ReaderCoverage {
  let totalWords = 0
  let knownWords = 0
  let masteredWords = 0

  for (const t of tokens) {
    if (!t.isWord) continue
    totalWords++
    if (t.match) {
      knownWords++
      if (t.match.level >= 4) {
        masteredWords++
      }
    }
  }

  return {
    totalWords,
    knownWords,
    masteredWords,
    coveragePercent:
      totalWords > 0 ? Math.round((knownWords / totalWords) * 100) : 0
  }
}
