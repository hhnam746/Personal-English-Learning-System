import { useSoundStore } from '@/lib/zustand/sound.store'

let sharedCtx: AudioContext | null = null

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!useSoundStore.getState().enabled) return null
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext
  if (!Ctor) return null
  if (!sharedCtx) {
    sharedCtx = new Ctor()
  }
  if (sharedCtx.state === 'suspended') {
    void sharedCtx.resume().catch(() => {})
  }
  return sharedCtx
}

function vibrate(pattern: number | number[]): void {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(pattern)
    } catch {
      // Ignore unsupported haptic failures
    }
  }
}

function playTone(
  freq: number,
  durationMs: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.08,
  delayMs = 0
): void {
  const ctx = getAudioContext()
  if (!ctx) return

  const start = ctx.currentTime + delayMs / 1000
  const stop = start + durationMs / 1000

  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, start)

  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.015)
  gain.gain.exponentialRampToValueAtTime(0.0001, stop)

  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(start)
  osc.stop(stop + 0.02)
}

/** Crisp tactile micro-click for tile assembly or buttons. */
export function playTap(): void {
  playTone(620, 45, 'triangle', 0.04)
}

/** Soft airy tick when flipping flashcards. */
export function playFlip(): void {
  playTone(410, 55, 'sine', 0.05)
  playTone(540, 55, 'sine', 0.04, 35)
}

/** Ascending reward chime whose pitch climbs gently with active combo streak. */
export function playCorrect(combo = 1): void {
  const semitoneBoost = Math.min(6, Math.max(0, combo - 1))
  const scale = Math.pow(2, semitoneBoost / 12)
  playTone(523.25 * scale, 110, 'sine', 0.08)
  playTone(659.25 * scale, 140, 'triangle', 0.09, 70)
  vibrate(15)
}

/** Gentle low non-punitive feedback tone when answer is incorrect. */
export function playWrong(): void {
  playTone(220, 120, 'triangle', 0.07)
  playTone(175, 160, 'sine', 0.07, 90)
  vibrate([25, 35, 25])
}

/** Bright major arpeggio fanfare for completing a session or goal. */
export function playCelebration(): void {
  const notes = [523.25, 659.25, 783.99, 1046.5]
  notes.forEach((freq, i) => {
    playTone(freq, 170, 'triangle', 0.08, i * 85)
  })
  vibrate([20, 40, 30])
}
