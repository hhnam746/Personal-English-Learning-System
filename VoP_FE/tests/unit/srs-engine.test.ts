import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  calculateNextSrs,
  computeStreakUpdate,
  computeXpRank,
  scorePronunciation,
  forecastGoldenTime,
  buildDailyReminderIcs,
  isLeech
} from '../../src/lib/srs-engine.ts'

test('calculateNextSrs advances levels and adapts intervals across ratings', () => {
  const now = new Date('2026-12-09T10:00:00Z')
  const base = { level: 0, easeFactor: 2.5, intervalHours: 0, reps: 0, lapses: 0 }

  const good = calculateNextSrs(base, 'good', now)
  assert.equal(good.level, 1)
  assert.equal(good.intervalHours, 12)
  assert.equal(good.reps, 1)

  const easy = calculateNextSrs(base, 'easy', now)
  assert.equal(easy.level, 2)
  assert.ok(easy.easeFactor > 2.5)
  assert.ok(easy.intervalHours >= 24)

  const hard = calculateNextSrs({ ...base, level: 2 }, 'hard', now)
  assert.equal(hard.level, 2)
  assert.ok(hard.easeFactor < 2.5)
  assert.equal(hard.intervalHours, 14)

  const again = calculateNextSrs({ ...base, level: 4, lapses: 2 }, 'again', now)
  assert.equal(again.level, 2)
  assert.equal(again.lapses, 3)
  assert.equal(again.isLeech, true)
  assert.equal(isLeech(again.lapses), true)
  assert.equal(again.intervalLabel, '10 phút')
})

test('computeStreakUpdate handles consecutive days, 7-day freeze reward, 2-day freeze recovery, and reset', () => {
  const firstDay = computeStreakUpdate({
    currentStreak: 0,
    longestStreak: 0,
    streakFreezes: 1,
    lastStudyDate: null,
    todayDate: '2026-12-09'
  })
  assert.equal(firstDay.currentStreak, 1)
  assert.equal(firstDay.longestStreak, 1)

  const sameDay = computeStreakUpdate({
    currentStreak: 4,
    longestStreak: 5,
    streakFreezes: 1,
    lastStudyDate: '2026-12-09',
    todayDate: '2026-12-09'
  })
  assert.equal(sameDay.currentStreak, 4)

  const seventhDay = computeStreakUpdate({
    currentStreak: 6,
    longestStreak: 6,
    streakFreezes: 1,
    lastStudyDate: '2026-12-08',
    todayDate: '2026-12-09'
  })
  assert.equal(seventhDay.currentStreak, 7)
  assert.equal(seventhDay.streakFreezes, 2)
  assert.equal(seventhDay.earnedFreeze, true)

  const freezeSaved = computeStreakUpdate({
    currentStreak: 5,
    longestStreak: 5,
    streakFreezes: 1,
    lastStudyDate: '2026-12-07',
    todayDate: '2026-12-09'
  })
  assert.equal(freezeSaved.currentStreak, 6)
  assert.equal(freezeSaved.streakFreezes, 0)
  assert.equal(freezeSaved.usedFreeze, true)

  const reset = computeStreakUpdate({
    currentStreak: 5,
    longestStreak: 10,
    streakFreezes: 0,
    lastStudyDate: '2026-12-07',
    todayDate: '2026-12-09'
  })
  assert.equal(reset.currentStreak, 1)
  assert.equal(reset.longestStreak, 10)
})

test('scorePronunciation handles English, accented Spanish/Italian, and Japanese CJK', () => {
  assert.equal(scorePronunciation('Resilient!', 'resilient').score, 100)
  assert.equal(scorePronunciation('corazon', 'corazón').passed, true)
  assert.equal(scorePronunciation('猫', '猫').score, 100)
  assert.equal(scorePronunciation('completely different', 'apple').passed, false)
})

test('computeXpRank, forecastGoldenTime, and buildDailyReminderIcs return valid outputs', () => {
  const rank = computeXpRank(500)
  assert.equal(rank.title, 'Bền bỉ')
  assert.ok(rank.progressPercent > 0 && rank.progressPercent <= 100)

  const now = new Date('2026-12-09T10:00:00')
  const forecast = forecastGoldenTime(
    [
      '2026-12-09T02:00:00Z',
      new Date(now.getTime() + 60 * 60 * 1000).toISOString(),
      new Date(now.getTime() + 6 * 3600 * 1000).toISOString(),
      new Date(now.getTime() + 25 * 3600 * 1000).toISOString()
    ],
    now
  )
  assert.equal(forecast.dueIn3Hours, 1)
  assert.ok(forecast.dueToday >= 1)
  assert.ok(forecast.nextDueAt !== null)

  const ics = buildDailyReminderIcs(20, 'https://personal-english-learning-system.vercel.app')
  assert.ok(ics.includes('BEGIN:VCALENDAR'))
  assert.ok(ics.includes('RRULE:FREQ=DAILY'))
})
