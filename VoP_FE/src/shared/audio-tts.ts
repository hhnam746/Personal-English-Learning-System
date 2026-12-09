import { useTtsStore } from '@/lib/zustand/tts.store'

/**
 * 3-Tier Studio Audio TTS Engine:
 * Tier 1: Explicit human MP3 audioUrl (from dictionaryapi.dev or saved URL) handled by SpeakButton
 * Tier 2: Neural Studio TTS via Vercel Serverless (/api/tts) with in-memory blob cache
 * Tier 3: Smart ranked Web Speech API fallback (awaits voiceschanged, prefers Natural/Neural/Google)
 */

export const LANGUAGE_VOICE_MAP: Record<string, string> = {
  en: 'en-US',
  ja: 'ja-JP',
  es: 'es-ES',
  it: 'it-IT',
  vi: 'vi-VN'
}

const audioBlobCache = new Map<string, string>()
let activeHtmlAudio: HTMLAudioElement | null = null

export function resolveLocale(language: string = 'en'): string {
  const { enAccent, esAccent } = useTtsStore.getState()
  if (language === 'en') return enAccent
  if (language === 'es') return esAccent
  if (language === 'vi' || language === 'vi-VN') return 'vi-VN'
  if (language.includes('-')) return language
  return LANGUAGE_VOICE_MAP[language] || 'en-US'
}

export function stopAllTTS(): void {
  if (activeHtmlAudio) {
    try {
      activeHtmlAudio.pause()
      activeHtmlAudio.currentTime = 0
    } catch {
      // Ignore cleanup error
    }
    activeHtmlAudio = null
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel()
    } catch {
      // Ignore cleanup error
    }
  }
}

async function fetchNeuralAudioUrl(
  text: string,
  locale: string,
  gender: 'female' | 'male',
  rate: number
): Promise<string> {
  const cacheKey = `${locale}|${gender}|${rate.toFixed(2)}|${text}`
  const existing = audioBlobCache.get(cacheKey)
  if (existing) return existing

  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 5000)
  try {
    const params = new URLSearchParams({
      text: text.slice(0, 500),
      lang: locale,
      gender,
      rate: String(rate)
    })
    const res = await fetch(`/api/tts?${params.toString()}`, {
      signal: controller.signal
    })
    const contentType = res.headers.get('content-type') || ''
    if (!res.ok || !contentType.startsWith('audio/')) {
      throw new Error(`Neural TTS unavailable (${res.status})`)
    }
    const blob = await res.blob()
    const objectUrl = URL.createObjectURL(blob)

    if (audioBlobCache.size >= 80) {
      const oldestKey = audioBlobCache.keys().next().value
      if (oldestKey) {
        const oldUrl = audioBlobCache.get(oldestKey)
        if (oldUrl) URL.revokeObjectURL(oldUrl)
        audioBlobCache.delete(oldestKey)
      }
    }
    audioBlobCache.set(cacheKey, objectUrl)
    return objectUrl
  } finally {
    window.clearTimeout(timeout)
  }
}

function playHtmlAudioUrl(url: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const audio = new Audio(url)
    activeHtmlAudio = audio
    audio.onended = () => {
      if (activeHtmlAudio === audio) activeHtmlAudio = null
      resolve()
    }
    audio.onerror = (err) => {
      if (activeHtmlAudio === audio) activeHtmlAudio = null
      reject(err)
    }
    void audio.play().catch((err) => {
      if (activeHtmlAudio === audio) activeHtmlAudio = null
      reject(err)
    })
  })
}

function getVoicesWithWait(timeoutMs = 350): Promise<SpeechSynthesisVoice[]> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      resolve([])
      return
    }
    const initial = window.speechSynthesis.getVoices()
    if (initial.length > 0) {
      resolve(initial)
      return
    }
    let settled = false
    const done = () => {
      if (settled) return
      settled = true
      window.speechSynthesis.removeEventListener('voiceschanged', onChanged)
      resolve(window.speechSynthesis.getVoices())
    }
    const onChanged = () => done()
    window.speechSynthesis.addEventListener('voiceschanged', onChanged)
    window.setTimeout(done, timeoutMs)
  })
}

function pickBestWebSpeechVoice(
  voices: SpeechSynthesisVoice[],
  locale: string
): SpeechSynthesisVoice | undefined {
  const short = locale.slice(0, 2).toLowerCase()
  const candidates = voices.filter((v) => v.lang.toLowerCase().startsWith(short))
  if (!candidates.length) return undefined

  const scoreVoice = (v: SpeechSynthesisVoice): number => {
    let score = 0
    const name = v.name.toLowerCase()
    const lang = v.lang.toLowerCase()
    if (lang === locale.toLowerCase()) score += 40
    if (name.includes('natural') || name.includes('neural')) score += 50
    if (name.includes('google')) score += 35
    if (name.includes('enhanced') || name.includes('premium') || name.includes('siri')) score += 30
    if (!v.localService) score += 10
    return score
  }

  return [...candidates].sort((a, b) => scoreVoice(b) - scoreVoice(a))[0]
}

async function playWebSpeechFallback(
  text: string,
  locale: string,
  rate?: number
): Promise<void> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    throw new Error('SpeechSynthesis not supported on this device.')
  }

  const voices = await getVoicesWithWait()

  return new Promise((resolve, reject) => {
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = locale
    utterance.rate = rate ?? (locale.startsWith('ja') ? 0.9 : 0.96)

    const best = pickBestWebSpeechVoice(voices, locale)
    if (best) {
      utterance.voice = best
    }

    utterance.onend = () => resolve()
    utterance.onerror = (e) => reject(e)
    window.speechSynthesis.speak(utterance)
  })
}

/** Play speech using studio Neural TTS (/api/tts) with ranked Web Speech API fallback. */
export async function playTTS(
  term: string,
  language: string = 'en',
  rate?: number
): Promise<void> {
  const text = term.trim()
  if (!text) return

  stopAllTTS()

  const locale = resolveLocale(language)
  const { gender, useNeuralTts } = useTtsStore.getState()
  const effectiveRate = rate ?? (locale.startsWith('ja') ? 0.92 : 0.98)

  if (
    useNeuralTts &&
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    navigator.onLine
  ) {
    try {
      const audioUrl = await fetchNeuralAudioUrl(
        text,
        locale,
        gender,
        effectiveRate
      )
      await playHtmlAudioUrl(audioUrl)
      return
    } catch {
      // Gracefully fall back to ranked Web Speech API
    }
  }

  await playWebSpeechFallback(text, locale, effectiveRate)
}
