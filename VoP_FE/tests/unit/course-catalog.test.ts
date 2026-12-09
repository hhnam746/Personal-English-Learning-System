import { test } from 'node:test'
import assert from 'node:assert/strict'
import { TOPIC_DECKS, STARTER_DECKS } from '../../src/features/vocabularies/data/starter-decks.ts'

test('course catalog provides 240+ CEFR A1-C1 words across all 4 languages without duplicates', () => {
  const langs = ['en', 'ja', 'es', 'it'] as const
  let grandTotal = 0

  for (const lang of langs) {
    const decks = TOPIC_DECKS[lang]
    assert.ok(decks.length >= 3, `${lang} should have >= 3 graded courses`)
    assert.ok(
      decks.some((d) => d.cefr === 'B2-C1' || d.cefr === 'C1'),
      `${lang} must include B2-C1 / C1 level course`
    )

    const seen = new Set<string>()
    let count = 0
    for (const deck of decks) {
      for (const item of deck.items) {
        count++
        grandTotal++
        const norm = item.term.trim().toLowerCase()
        assert.equal(seen.has(norm), false, `Duplicate term "${item.term}" in ${lang}`)
        seen.add(norm)
        assert.ok(item.meanings[0]?.meaningVi.trim(), `Missing Vietnamese meaning for ${item.term}`)
        const ex = item.meanings[0]?.examples[0]
        assert.ok(ex?.sentenceEn.trim(), `Missing example sentence for ${item.term}`)
        if (ex?.clozeSentenceEn) {
          assert.ok(ex.clozeSentenceEn.includes('________'), `Invalid cloze marker for ${item.term}`)
          assert.ok(ex.clozeAnswer?.trim(), `Missing clozeAnswer for ${item.term}`)
        }
      }
    }

    assert.ok(count >= 50, `${lang} expected >= 50 words, got ${count}`)
    assert.ok(STARTER_DECKS[lang].length > 0, `STARTER_DECKS[${lang}] must remain populated`)
  }

  assert.ok(grandTotal >= 240, `Expected >= 240 total catalog words, got ${grandTotal}`)
})
