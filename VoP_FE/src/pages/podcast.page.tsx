import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Headphones,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Repeat,
  Volume2,
  BookOpen,
  Clock
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { LoadingState, ErrorState } from '@/components/query-state'
import { useVocabularies } from '@/features/vocabularies/hooks/use-vocabularies'
import { useLanguageStore, SUPPORTED_LANGUAGES } from '@/lib/zustand/language.store'
import { playTTS } from '@/shared/audio-tts'

function speakVietnamese(text: string, rate = 1): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text.trim()) {
      resolve()
      return
    }
    try {
      window.speechSynthesis.cancel()
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = 'vi-VN'
      utterance.rate = rate
      const voices = window.speechSynthesis.getVoices()
      const viVoice = voices.find((v) => v.lang.toLowerCase().startsWith('vi'))
      if (viVoice) utterance.voice = viVoice
      utterance.onend = () => resolve()
      utterance.onerror = () => resolve()
      window.speechSynthesis.speak(utterance)
    } catch {
      resolve()
    }
  })
}

function waitMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export default function PodcastPage() {
  const { currentLanguage } = useLanguageStore()
  const activeLang =
    SUPPORTED_LANGUAGES.find((l) => l.code === currentLanguage) ||
    SUPPORTED_LANGUAGES[0]

  const [source, setSource] = useState<'all' | 'due' | 'leech'>('all')
  const [speed, setSpeed] = useState<number>(1)
  const [pauseSec, setPauseSec] = useState<number>(2.5)
  const [readExamples, setReadExamples] = useState(true)
  const [loopDeck, setLoopDeck] = useState(true)
  const [playing, setPlaying] = useState(false)
  const [index, setIndex] = useState(0)
  const [phase, setPhase] = useState<'idle' | 'term' | 'pause' | 'meaning' | 'example'>('idle')

  const runIdRef = useRef(0)

  const query = useVocabularies({
    language: currentLanguage,
    dueOnly: source === 'due',
    leechOnly: source === 'leech',
    sort: 'level',
    page: 1,
    pageSize: 100
  })

  const words = useMemo(() => query.data?.items || [], [query.data?.items])
  const safeIndex = words.length > 0 ? index % words.length : 0
  const currentWord = words[safeIndex]

  useEffect(() => {
    return () => {
      runIdRef.current += 1
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  useEffect(() => {
    if (!playing || !words.length) {
      return
    }

    const myRunId = ++runIdRef.current

    const runLoop = async () => {
      let cursor = safeIndex
      while (runIdRef.current === myRunId && words.length > 0) {
        const w = words[cursor]
        if (!w) break

        setIndex(cursor)
        setPhase('term')
        try {
          await playTTS(w.term, w.language || currentLanguage, speed)
        } catch {
          // Continue even if TTS utterance throws on unsupported locale
        }
        if (runIdRef.current !== myRunId) break

        setPhase('pause')
        await waitMs(pauseSec * 1000)
        if (runIdRef.current !== myRunId) break

        const meaning = w.meanings[0]?.meaningVi
        if (meaning) {
          setPhase('meaning')
          await speakVietnamese(meaning, Math.min(1.15, speed))
        }
        if (runIdRef.current !== myRunId) break

        const example = w.meanings[0]?.examples?.[0]?.sentenceEn
        if (readExamples && example) {
          setPhase('example')
          await waitMs(400)
          if (runIdRef.current !== myRunId) break
          try {
            await playTTS(example, w.language || currentLanguage, speed)
          } catch {
            // Ignore example TTS error
          }
        }
        if (runIdRef.current !== myRunId) break

        await waitMs(900)
        if (runIdRef.current !== myRunId) break

        if (cursor + 1 < words.length) {
          cursor += 1
        } else if (loopDeck) {
          cursor = 0
        } else {
          setPlaying(false)
          setPhase('idle')
          break
        }
      }
    }

    void runLoop()

    return () => {
      if (runIdRef.current === myRunId) {
        runIdRef.current += 1
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [playing, words, safeIndex, currentLanguage, speed, pauseSec, readExamples, loopDeck])

  const stopPlayback = () => {
    runIdRef.current += 1
    setPlaying(false)
    setPhase('idle')
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
  }

  const stepWord = (delta: number) => {
    if (!words.length) return
    const next = (safeIndex + delta + words.length) % words.length
    setIndex(next)
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div className="page-heading flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2">
            <Headphones className="w-6 h-6 text-[#FD5F01]" />
            Podcast Ôn Từ Rảnh Tay
          </h1>
          <p>
            Nghe ôn thụ động khi đi bộ, lái xe hoặc nghỉ ngơi ({activeLang.flag} {activeLang.label})
          </p>
        </div>
      </div>

      {/* Source & Player Config */}
      <div className="rounded-3xl p-4 bg-card/75 backdrop-blur-xl border border-border/60 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['all', 'Tất cả từ'],
                ['due', 'Đến hạn (Giờ vàng)'],
                ['leech', 'Từ hay quên']
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  stopPlayback()
                  setSource(key)
                  setIndex(0)
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer transition-all ${
                  source === key
                    ? 'bg-[#FD5F01] text-white border-[#FD5F01]'
                    : 'bg-muted/50 text-muted-foreground border-border/60 hover:text-foreground'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-muted-foreground font-semibold">Tốc độ:</span>
            {[0.75, 1, 1.2].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSpeed(s)}
                className={`px-2 py-1 rounded-lg font-bold border cursor-pointer ${
                  speed === s
                    ? 'bg-foreground text-background border-foreground'
                    : 'bg-muted/40 text-muted-foreground border-border/50'
                }`}
              >
                {s}x
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground pt-2 border-t border-border/40">
          <div className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#FD5F01]" />
            <span>Nghỉ nhớ nghĩa:</span>
            {[1.5, 2.5, 4].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => setPauseSec(sec)}
                className={`px-2 py-0.5 rounded-md border font-semibold cursor-pointer ${
                  pauseSec === sec
                    ? 'border-[#FD5F01] text-[#FD5F01] bg-[#FD5F01]/10'
                    : 'border-border/50'
                }`}
              >
                {sec}s
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <Checkbox
              checked={readExamples}
              onCheckedChange={(v) => setReadExamples(v === true)}
            />
            Đọc câu ví dụ
          </label>

          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <Checkbox
              checked={loopDeck}
              onCheckedChange={(v) => setLoopDeck(v === true)}
            />
            <Repeat className="w-3.5 h-3.5" />
            Lặp lại danh sách
          </label>
        </div>
      </div>

      {/* Player Deck */}
      {query.isPending ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState error={query.error} retry={() => void query.refetch()} />
      ) : !currentWord ? (
        <div className="empty-state glass-panel">
          <BookOpen className="w-10 h-10 text-[#FD5F01] mx-auto mb-2" />
          <h2>Chưa có từ nào trong danh sách phát</h2>
          <p>Thêm từ mới hoặc chuyển bộ lọc sang "Tất cả từ".</p>
          <Button asChild className="btn btn-primary mt-3">
            <Link to="/library">Vào Kho từ vựng</Link>
          </Button>
        </div>
      ) : (
        <section className="rounded-3xl p-6 sm:p-8 bg-gradient-to-br from-[#FD5F01]/12 via-card/90 to-amber-500/10 border border-border/70 shadow-xl backdrop-blur-2xl text-center space-y-5">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              Thẻ <strong className="text-foreground">{safeIndex + 1}</strong> / {words.length}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-card/80 border border-border/60 font-semibold text-[#FD5F01]">
              <Volume2 className={`w-3.5 h-3.5 ${playing ? 'animate-pulse' : ''}`} />
              {phase === 'term'
                ? 'Đang phát từ vựng…'
                : phase === 'pause'
                  ? `Hãy tự nhớ nghĩa (${pauseSec}s)…`
                  : phase === 'meaning'
                    ? 'Đang đọc nghĩa tiếng Việt…'
                    : phase === 'example'
                      ? 'Đang đọc câu ví dụ…'
                      : 'Sẵn sàng phát'}
            </span>
          </div>

          <div className="py-4 space-y-2">
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-foreground">
              {currentWord.term}
            </h2>
            {(currentWord.phoneticReading || currentWord.ipa) && (
              <p className="text-sm text-muted-foreground">
                {currentWord.phoneticReading || currentWord.ipa}
              </p>
            )}

            <div
              className={`mt-4 pt-4 border-t border-border/40 transition-opacity duration-300 ${
                phase === 'term' || phase === 'pause' ? 'opacity-35' : 'opacity-100'
              }`}
            >
              <p className="text-lg font-bold text-[#FD5F01]">
                {currentWord.meanings[0]?.meaningVi}
              </p>
              {currentWord.meanings[0]?.examples?.[0]?.sentenceEn && (
                <p className="text-sm text-muted-foreground italic mt-2">
                  "{currentWord.meanings[0].examples[0].sentenceEn}"
                </p>
              )}
            </div>
          </div>

          {/* Big Commute Controls */}
          <div className="flex items-center justify-center gap-4 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => stepWord(-1)}
              aria-label="Từ trước"
              className="w-12 h-12 rounded-full cursor-pointer"
            >
              <SkipBack className="w-5 h-5" />
            </Button>

            <Button
              type="button"
              onClick={() => (playing ? stopPlayback() : setPlaying(true))}
              aria-label={playing ? 'Tạm dừng Podcast' : 'Phát Podcast ôn từ'}
              className="w-16 h-16 rounded-full bg-[#FD5F01] hover:bg-[#e05401] text-white shadow-xl cursor-pointer flex items-center justify-center"
            >
              {playing ? (
                <Pause className="w-7 h-7 fill-white" />
              ) : (
                <Play className="w-7 h-7 fill-white ml-0.5" />
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => stepWord(1)}
              aria-label="Từ tiếp theo"
              className="w-12 h-12 rounded-full cursor-pointer"
            >
              <SkipForward className="w-5 h-5" />
            </Button>
          </div>
        </section>
      )}
    </div>
  )
}
