import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  tokenizeForReader,
  computeReaderCoverage,
  splitIntoSentences
} from '../../src/lib/reader-utils.ts'

test('tokenizeForReader matches exact English words and common inflections', () => {
  const vocabs = [
    { id: '1', term: 'resilient', level: 4, meaningVi: 'Kiên cường' },
    { id: '2', term: 'study', level: 2, meaningVi: 'Học tập' },
    { id: '3', term: 'build', level: 5, meaningVi: 'Xây dựng' }
  ]

  const tokens = tokenizeForReader(
    'She remained resilient while studying and building habits.',
    vocabs,
    'en'
  )

  const matchedTerms = tokens
    .filter((t) => t.match)
    .map((t) => `${t.text}->${t.match?.term}`)

  assert.deepEqual(matchedTerms, [
    'resilient->resilient',
    'studying->study',
    'building->build'
  ])

  const coverage = computeReaderCoverage(tokens)
  assert.equal(coverage.knownWords, 3)
  assert.equal(coverage.masteredWords, 2)
  assert.ok(coverage.coveragePercent > 0)
})

test('tokenizeForReader matches multi-character Japanese saved terms cleanly', () => {
  const vocabs = [
    { id: 'ja-1', term: '日本語', level: 3, meaningVi: 'Tiếng Nhật' },
    { id: 'ja-2', term: '猫', level: 5, meaningVi: 'Con mèo' }
  ]
  const tokens = tokenizeForReader('毎日日本語と猫を見ます。', vocabs, 'ja')
  const matched = tokens.filter((t) => t.match).map((t) => t.match?.term)
  assert.deepEqual(matched, ['日本語', '猫'])
})

test('splitIntoSentences splits multi-sentence passages cleanly', () => {
  const s = splitIntoSentences('First sentence. Second one! Third?')
  assert.equal(s.length, 3)
})
