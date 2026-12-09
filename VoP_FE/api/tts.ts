export const maxDuration = 15

const USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36'

const GOOGLE_LOCALE_MAP: Record<string, string> = {
  en: 'en-US',
  'en-us': 'en-US',
  'en-gb': 'en-GB',
  ja: 'ja',
  'ja-jp': 'ja',
  es: 'es-ES',
  'es-es': 'es-ES',
  'es-mx': 'es-MX',
  it: 'it',
  'it-it': 'it',
  vi: 'vi',
  'vi-vn': 'vi'
}

function normalizeLocale(rawLang: string | null): string {
  const key = (rawLang || 'en-US').trim().toLowerCase()
  return GOOGLE_LOCALE_MAP[key] ?? 'en-US'
}

interface DictionaryPhonetic {
  audio?: string
}

interface DictionaryEntry {
  phonetics?: DictionaryPhonetic[]
}

async function fetchHumanEnglishWordMp3(
  word: string,
  locale: string
): Promise<ArrayBuffer | null> {
  if (!locale.startsWith('en-')) return null
  if (!/^[a-zA-Z][a-zA-Z'-]{0,48}$/.test(word)) return null

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 1800)

  try {
    const dictRes = await fetch(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word.toLowerCase())}`,
      {
        signal: controller.signal,
        headers: { 'User-Agent': USER_AGENT }
      }
    )
    if (!dictRes.ok) return null

    const entries = (await dictRes.json()) as DictionaryEntry[]
    const audioUrls = entries
      .flatMap((entry) => entry.phonetics ?? [])
      .map((phonetic) => phonetic.audio?.trim() || '')
      .filter((url) => url.startsWith('http'))

    if (audioUrls.length === 0) return null

    const preferUk = locale === 'en-GB'
    const preferred =
      audioUrls.find((url) =>
        preferUk ? url.includes('-uk.') : url.includes('-us.')
      ) ??
      audioUrls.find((url) =>
        preferUk ? url.includes('-uk') : !url.includes('-uk')
      ) ??
      audioUrls[0]

    const audioRes = await fetch(preferred, {
      signal: controller.signal,
      headers: { 'User-Agent': USER_AGENT }
    })
    if (!audioRes.ok) return null

    const buf = await audioRes.arrayBuffer()
    if (buf.byteLength < 800) return null
    return buf
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

function splitTextIntoChunks(text: string, maxLen = 180): string[] {
  if (text.length <= maxLen) return [text]

  const chunks: string[] = []
  let remaining = text.trim()

  while (remaining.length > maxLen) {
    const slice = remaining.slice(0, maxLen)
    let splitIdx = -1

    for (const sep of ['.', '!', '?', '。', '！', '？', ';', ',', '、', ' ']) {
      const idx = slice.lastIndexOf(sep)
      if (idx > maxLen * 0.4) {
        splitIdx = idx + 1
        break
      }
    }

    if (splitIdx <= 0) {
      splitIdx = maxLen
    }

    const head = remaining.slice(0, splitIdx).trim()
    if (head) chunks.push(head)
    remaining = remaining.slice(splitIdx).trim()
  }

  if (remaining) chunks.push(remaining)
  return chunks
}

async function fetchGoogleTtsChunk(
  chunk: string,
  tl: string,
  signal: AbortSignal
): Promise<ArrayBuffer> {
  const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(
    chunk
  )}&tl=${encodeURIComponent(tl)}&client=tw-ob`

  const res = await fetch(url, {
    signal,
    headers: {
      'User-Agent': USER_AGENT,
      Referer: 'https://translate.google.com/'
    }
  })

  if (!res.ok) {
    throw new Error(`Upstream TTS status ${res.status}`)
  }

  const contentType = res.headers.get('content-type') || ''
  if (!contentType.startsWith('audio/')) {
    throw new Error(`Unexpected upstream content-type: ${contentType}`)
  }

  const buf = await res.arrayBuffer()
  if (buf.byteLength === 0) {
    throw new Error('Empty upstream TTS audio buffer')
  }

  return buf
}

async function fetchGoogleTtsMp3(
  text: string,
  tl: string
): Promise<ArrayBuffer> {
  const chunks = splitTextIntoChunks(text, 180)
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 4500)

  try {
    const parts: ArrayBuffer[] = []
    for (const chunk of chunks) {
      const part = await fetchGoogleTtsChunk(chunk, tl, controller.signal)
      parts.push(part)
    }

    if (parts.length === 1) {
      return parts[0]
    }

    const totalBytes = parts.reduce((sum, part) => sum + part.byteLength, 0)
    const combined = new ArrayBuffer(totalBytes)
    const view = new Uint8Array(combined)
    let offset = 0
    for (const part of parts) {
      view.set(new Uint8Array(part), offset)
      offset += part.byteLength
    }
    return combined
  } finally {
    clearTimeout(timer)
  }
}

export async function GET(request: Request): Promise<Response> {
  const { searchParams } = new URL(request.url)
  const rawText = (searchParams.get('text') || '').trim()

  if (!rawText) {
    return new Response(JSON.stringify({ error: 'Missing text parameter' }), {
      status: 400,
      headers: { 'content-type': 'application/json' }
    })
  }

  const text = rawText.slice(0, 500)
  const locale = normalizeLocale(searchParams.get('lang'))

  // Tier 1: Real human native MP3 for single English words (fast 1.8s timeout)
  const humanAudio = await fetchHumanEnglishWordMp3(text, locale)
  if (humanAudio) {
    return new Response(humanAudio, {
      status: 200,
      headers: {
        'content-type': 'audio/mpeg',
        'x-tts-tier': 'human-dictionary',
        'cache-control': 'public, s-maxage=31536000, max-age=86400, immutable'
      }
    })
  }

  // Tier 2: Fast Google TTS MP3 proxy with chunk concatenation
  try {
    const ttsAudio = await fetchGoogleTtsMp3(text, locale)
    return new Response(ttsAudio, {
      status: 200,
      headers: {
        'content-type': 'audio/mpeg',
        'x-tts-tier': 'google-tts',
        'cache-control': 'public, s-maxage=31536000, max-age=86400, immutable'
      }
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'TTS proxy failed'
    return new Response(JSON.stringify({ error: message }), {
      status: 502,
      headers: {
        'content-type': 'application/json',
        'cache-control': 'no-store'
      }
    })
  }
}
