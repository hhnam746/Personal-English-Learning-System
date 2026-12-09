import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type EnglishAccent = 'en-US' | 'en-GB'
export type SpanishAccent = 'es-ES' | 'es-MX'
export type VoiceGender = 'female' | 'male'

interface TtsPrefsState {
  enAccent: EnglishAccent
  esAccent: SpanishAccent
  gender: VoiceGender
  useNeuralTts: boolean
  setEnAccent: (accent: EnglishAccent) => void
  setEsAccent: (accent: SpanishAccent) => void
  setGender: (gender: VoiceGender) => void
  setUseNeuralTts: (enabled: boolean) => void
}

export const useTtsStore = create<TtsPrefsState>()(
  persist(
    (set) => ({
      enAccent: 'en-US',
      esAccent: 'es-ES',
      gender: 'female',
      useNeuralTts: true,
      setEnAccent: (enAccent) => set({ enAccent }),
      setEsAccent: (esAccent) => set({ esAccent }),
      setGender: (gender) => set({ gender }),
      setUseNeuralTts: (useNeuralTts) => set({ useNeuralTts })
    }),
    {
      name: 'vop_tts_prefs_v1'
    }
  )
)
