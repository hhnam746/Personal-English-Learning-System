export type SrsRating = 'again' | 'hard' | 'good' | 'easy'

export interface SrsState {
  level: number
  easeFactor: number
  intervalHours: number
  reps: number
  lapses: number
}

export interface SrsResult extends SrsState {
  nextReviewAt: string
  intervalLabel: string
  isLeech: boolean
}

export interface StreakUpdateInput {
  currentStreak: number
  longestStreak: number
  streakFreezes: number
  lastStudyDate: string | null
  todayDate: string
}

export interface StreakUpdateResult {
  currentStreak: number
  longestStreak: number
  streakFreezes: number
  lastStudyDate: string
  usedFreeze: boolean
  earnedFreeze: boolean
}

export interface XpRankInfo {
  level: number
  title: string
  currentLevelXp: number
  nextLevelXp: number
  progressPercent: number
}

export interface GoldenTimeForecast {
  dueNow: number
  dueIn3Hours: number
  dueToday: number
  dueTomorrow: number
  nextDueAt: string | null
}

/** MochiMochi 5 memory levels mapped to base review intervals in hours. */
export const MOCHI_BASE_HOURS = [0, 12, 24, 72, 168, 720] as const

const XP_TIERS = [
  { minXp: 0, title: 'Tân binh' },
  { minXp: 150, title: 'Chăm chỉ' },
  { minXp: 450, title: 'Bền bỉ' },
  { minXp: 1000, title: 'Thông thái' },
  { minXp: 2000, title: 'Chinh phục' },
  { minXp: 4000, title: 'Bậc thầy' }
] as const

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/** Flag words repeatedly forgotten (3+ lapses) as leeches for focused drills. */
export function isLeech(lapses: number): boolean {
  return lapses >= 3
}

/** Format a review interval in hours/minutes into friendly Vietnamese text. */
export function formatIntervalLabel(intervalHours: number, minutesFallback?: number): string {
  if (minutesFallback && intervalHours <= 0) {
    return `${minutesFallback} phút`
  }
  if (intervalHours < 24) {
    return `${Math.max(1, intervalHours)} giờ`
  }
  const days = Math.round(intervalHours / 24)
  return `${days} ngày`
}

/**
 * Compute next Mochi 5-tier + FSRS-lite review schedule from current state and rating.
 */
export function calculateNextSrs(
  state: SrsState,
  rating: SrsRating,
  now: Date = new Date()
): SrsResult {
  const safeLevel = clamp(Math.round(state.level || 0), 0, 5)
  const safeEase = clamp(Number(state.easeFactor || 2.5), 1.3, 3.0)
  const safeReps = Math.max(0, state.reps || 0)
  const safeLapses = Math.max(0, state.lapses || 0)

  let nextLevel: number
  let nextEase = safeEase
  let nextReps = safeReps
  let nextLapses = safeLapses
  let nextIntervalHours: number
  let nextReviewMs: number
  let intervalLabel: string

  if (rating === 'again') {
    nextLevel = safeLevel > 1 ? Math.max(1, safeLevel - 2) : 1
    nextLapses = safeLapses + 1
    nextEase = Number(clamp(safeEase - 0.2, 1.3, 3.0).toFixed(2))
    nextIntervalHours = 0
    nextReviewMs = now.getTime() + 10 * 60 * 1000
    intervalLabel = formatIntervalLabel(0, 10)
  } else if (rating === 'hard') {
    nextLevel = safeLevel === 0 ? 1 : safeLevel
    nextReps = safeReps + 1
    nextEase = Number(clamp(safeEase - 0.15, 1.3, 3.0).toFixed(2))
    nextIntervalHours = Math.max(4, Math.round(MOCHI_BASE_HOURS[nextLevel] * 0.6))
    nextReviewMs = now.getTime() + nextIntervalHours * 3600 * 1000
    intervalLabel = formatIntervalLabel(nextIntervalHours)
  } else if (rating === 'good') {
    nextLevel = clamp(safeLevel + 1, 1, 5)
    nextReps = safeReps + 1
    nextIntervalHours = Math.max(
      6,
      Math.round(MOCHI_BASE_HOURS[nextLevel] * (nextEase / 2.5))
    )
    nextReviewMs = now.getTime() + nextIntervalHours * 3600 * 1000
    intervalLabel = formatIntervalLabel(nextIntervalHours)
  } else {
    // easy
    nextLevel = safeLevel <= 1 ? clamp(safeLevel + 2, 1, 5) : clamp(safeLevel + 1, 1, 5)
    nextReps = safeReps + 1
    nextEase = Number(clamp(safeEase + 0.15, 1.3, 3.0).toFixed(2))
    nextIntervalHours = Math.max(
      12,
      Math.round(MOCHI_BASE_HOURS[nextLevel] * 1.35 * (nextEase / 2.5))
    )
    nextReviewMs = now.getTime() + nextIntervalHours * 3600 * 1000
    intervalLabel = formatIntervalLabel(nextIntervalHours)
  }

  return {
    level: nextLevel,
    easeFactor: nextEase,
    intervalHours: nextIntervalHours,
    reps: nextReps,
    lapses: nextLapses,
    nextReviewAt: new Date(nextReviewMs).toISOString(),
    intervalLabel,
    isLeech: isLeech(nextLapses)
  }
}

/** Map legacy flashcard rating ('remembered' | 'forgotten') or 4-tier rating to SrsRating. */
export function normalizeToSrsRating(
  rating: SrsRating | 'remembered' | 'forgotten'
): SrsRating {
  if (rating === 'remembered') return 'good'
  if (rating === 'forgotten') return 'again'
  return rating
}

function diffCalendarDays(fromYmd: string, toYmd: string): number {
  const from = Date.parse(`${fromYmd}T00:00:00Z`)
  const to = Date.parse(`${toYmd}T00:00:00Z`)
  if (Number.isNaN(from) || Number.isNaN(to)) return 999
  return Math.round((to - from) / 86_400_000)
}

/**
 * Update daily streak with automatic Streak Freeze protection for a missed day
 * and +1 freeze reward on every 7-day milestone (capped at 2).
 */
export function computeStreakUpdate(input: StreakUpdateInput): StreakUpdateResult {
  const { currentStreak, longestStreak, streakFreezes, lastStudyDate, todayDate } = input
  if (!lastStudyDate) {
    return {
      currentStreak: 1,
      longestStreak: Math.max(longestStreak, 1),
      streakFreezes,
      lastStudyDate: todayDate,
      usedFreeze: false,
      earnedFreeze: false
    }
  }

  const gap = diffCalendarDays(lastStudyDate, todayDate)
  if (gap <= 0) {
    return {
      currentStreak: Math.max(1, currentStreak),
      longestStreak: Math.max(longestStreak, currentStreak, 1),
      streakFreezes,
      lastStudyDate: gap === 0 ? todayDate : lastStudyDate,
      usedFreeze: false,
      earnedFreeze: false
    }
  }

  let nextStreak: number
  let nextFreezes = streakFreezes
  let usedFreeze = false
  let earnedFreeze = false

  if (gap === 1) {
    nextStreak = currentStreak + 1
  } else if (gap === 2 && streakFreezes > 0) {
    nextFreezes = streakFreezes - 1
    nextStreak = currentStreak + 1
    usedFreeze = true
  } else {
    nextStreak = 1
  }

  if (nextStreak > 0 && nextStreak % 7 === 0 && nextFreezes < 2) {
    nextFreezes += 1
    earnedFreeze = true
  }

  return {
    currentStreak: nextStreak,
    longestStreak: Math.max(longestStreak, nextStreak),
    streakFreezes: nextFreezes,
    lastStudyDate: todayDate,
    usedFreeze,
    earnedFreeze
  }
}

/** Compute learner XP level, Vietnamese rank title, and progress toward next tier. */
export function computeXpRank(xp: number): XpRankInfo {
  const safeXp = Math.max(0, Math.floor(xp || 0))
  let tierIndex = 0
  for (let i = XP_TIERS.length - 1; i >= 0; i--) {
    if (safeXp >= XP_TIERS[i].minXp) {
      tierIndex = i
      break
    }
  }
  const currentTier = XP_TIERS[tierIndex]
  const nextTier = XP_TIERS[tierIndex + 1]
  if (!nextTier) {
    return {
      level: tierIndex + 1,
      title: currentTier.title,
      currentLevelXp: safeXp,
      nextLevelXp: safeXp,
      progressPercent: 100
    }
  }
  const span = nextTier.minXp - currentTier.minXp
  const gained = safeXp - currentTier.minXp
  return {
    level: tierIndex + 1,
    title: currentTier.title,
    currentLevelXp: gained,
    nextLevelXp: span,
    progressPercent: clamp(Math.round((gained / span) * 100), 0, 100)
  }
}

function normalizeSpokenText(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[.,!?;:'"¿¡。、！？]/g, '')
    .replace(/\s+/g, ' ')
}

function levenshtein(a: string, b: string): number {
  const m = a.length
  const n = b.length
  if (m === 0) return n
  if (n === 0) return m
  const dp: number[] = Array.from({ length: n + 1 }, (_, j) => j)
  for (let i = 1; i <= m; i++) {
    let prev = dp[0]
    dp[0] = i
    for (let j = 1; j <= n; j++) {
      const temp = dp[j]
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost)
      prev = temp
    }
  }
  return dp[n]
}

/**
 * Score pronunciation speech transcript against target vocabulary term (0-100).
 * Keeps CJK characters intact while stripping punctuation and combining marks.
 */
export function scorePronunciation(
  spoken: string,
  target: string
): {
  score: number
  passed: boolean
  normalizedSpoken: string
  normalizedTarget: string
} {
  const normalizedSpoken = normalizeSpokenText(spoken)
  const normalizedTarget = normalizeSpokenText(target)

  if (!normalizedSpoken || !normalizedTarget) {
    return { score: 0, passed: false, normalizedSpoken, normalizedTarget }
  }
  if (normalizedSpoken === normalizedTarget) {
    return { score: 100, passed: true, normalizedSpoken, normalizedTarget }
  }
  if (normalizedSpoken.includes(normalizedTarget)) {
    return { score: 92, passed: true, normalizedSpoken, normalizedTarget }
  }

  const maxLen = Math.max(normalizedSpoken.length, normalizedTarget.length)
  const dist = levenshtein(normalizedSpoken, normalizedTarget)
  const score = clamp(Math.round(((maxLen - dist) / maxLen) * 100), 0, 100)
  return {
    score,
    passed: score >= 75,
    normalizedSpoken,
    normalizedTarget
  }
}

/** Build Golden Time forecast buckets from ISO `nextReviewAt` timestamps. */
export function forecastGoldenTime(
  nextReviewDates: (string | null | undefined)[],
  now: Date = new Date()
): GoldenTimeForecast {
  const nowMs = now.getTime()
  const in3HoursMs = nowMs + 3 * 3600 * 1000
  const endOfToday = new Date(now)
  endOfToday.setHours(23, 59, 59, 999)
  const endOfTodayMs = endOfToday.getTime()
  const endOfTomorrowMs = endOfTodayMs + 24 * 3600 * 1000

  let dueNow = 0
  let dueIn3Hours = 0
  let dueToday = 0
  let dueTomorrow = 0
  let earliestFutureMs: number | null = null

  for (const raw of nextReviewDates) {
    if (!raw) continue
    const ts = Date.parse(raw)
    if (Number.isNaN(ts)) continue
    if (ts <= nowMs) {
      dueNow++
    } else {
      if (earliestFutureMs === null || ts < earliestFutureMs) {
        earliestFutureMs = ts
      }
      if (ts <= in3HoursMs) dueIn3Hours++
      if (ts <= endOfTodayMs) dueToday++
      else if (ts <= endOfTomorrowMs) dueTomorrow++
    }
  }

  return {
    dueNow,
    dueIn3Hours,
    dueToday,
    dueTomorrow,
    nextDueAt: earliestFutureMs !== null ? new Date(earliestFutureMs).toISOString() : null
  }
}

/** Generate an RFC 5545 recurring daily calendar reminder (.ics) for Golden Time study. */
export function buildDailyReminderIcs(hour: number, appUrl: string): string {
  const safeHour = clamp(Math.round(hour), 0, 23)
  const hh = String(safeHour).padStart(2, '0')
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  const stamp = `${y}${m}${d}T${hh}0000`

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//VOP Recall//Daily Study Reminder//VI',
    'BEGIN:VEVENT',
    `UID:vop-recall-daily-${hh}@vercel.app`,
    `DTSTAMP:${y}${m}${d}T000000Z`,
    `DTSTART:${stamp}`,
    'DURATION:PT15M',
    'RRULE:FREQ=DAILY',
    'SUMMARY:Thời điểm vàng ôn từ vựng — VOP Recall',
    `DESCRIPTION:Dành 5-10 phút hoàn thành mục tiêu từ vựng hôm nay tại ${appUrl}`,
    `URL:${appUrl}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT5M',
    'ACTION:DISPLAY',
    'DESCRIPTION:Đến giờ ôn từ vựng VOP Recall!',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n')
}
