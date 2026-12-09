import { Communicate } from 'edge-tts-universal'

export const maxDuration = 25

type VoiceGender = 'female' | 'male'

const VOICE_TABLE: Record<string, Record<VoiceGender, string>> = {
  'en-US': { female: 'en-US-AriaNeural', male: 'en-US-GuyNeural' },
  'en-GB': { female: 'en-GB-SoniaNeural', male: 'en-GB-RyanNeural' },
  'ja-JP': { female: 'ja-JP-NanamiNeural', male: 'ja-JP-KeitaNeural' },
  'es-ES': { female: 'es-ES-ElviraNeural', male: 'es-ES-AlvaroNeural' },
  'es-MX': { female: 'es-MX-DaliaNeural', male: 'es-MX-JorgeNeural' },
  'it-IT': { female: 'it-IT-ElsaNeural', male: 'it-IT-DiegoNeural' },
  'vi-VN': { female: 'vi-VN-HoaiMyNeural', male: 'vi-VN-NamMinhNeural' }
}

function resolveVoice(lang: string, gender: VoiceGender): string {
  if (VOICE_TABLE[lang]) {
    return VOICE_TABLE[lang][gender]
  }
  const short = lang.slice(0, 2).toLowerCase()
  const fallbackKey =
    short === 'ja'
      ? 'ja-JP'
      : short === 'es'
        ? 'es-ES'
        : short === 'it'
          ? 'it-IT'
          : short === 'vi'
            ? 'vi-VN'
            : 'en-US'
  return VOICE_TABLE[fallbackKey][gender]
}

function formatEdgeRate(rateNum: number): string {
  if (Number.isNaN(rateNum)) return '+0%'
  const clamped = Math.min(1.5, Math.max(0.5, rateNum))
  const pct = Math.round((clamped - 1) * 100)
  return pct >= 0 ? `+${pct}%` : `${pct}%`
}

export async function GET(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url)
    const rawText = (url.searchParams.get('text') || '').trim()
    if (!rawText) {
      return new Response(JSON.stringify({ error: 'Missing text parameter' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    const text = rawText.slice(0, 500)
    const lang = url.searchParams.get('lang') || 'en-US'
    const gender: VoiceGender =
      url.searchParams.get('gender') === 'male' ? 'male' : 'female'
    const rateNum = Number(url.searchParams.get('rate') || '1')

    const voice = resolveVoice(lang, gender)
    const rate = formatEdgeRate(rateNum)

    const tts = new Communicate(text, { voice, rate })
    const chunks: Buffer[] = []

    for await (const chunk of tts.stream()) {
      if (chunk.type === 'audio' && chunk.data) {
        chunks.push(Buffer.from(chunk.data))
      }
    }

    const audioBuffer = Buffer.concat(chunks)
    if (!audioBuffer.length) {
      throw new Error('Empty audio stream received from upstream TTS')
    }

    return new Response(new Uint8Array(audioBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Content-Length': String(audioBuffer.length),
        'Cache-Control': 'public, s-maxage=31536000, max-age=86400, immutable'
      }
    })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'TTS synthesis failed'
    return new Response(JSON.stringify({ error: msg }), {
      status: 502,
      headers: { 'Content-Type': 'application/json' }
    })
  }
}
