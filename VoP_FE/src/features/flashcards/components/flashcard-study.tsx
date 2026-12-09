import { useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  Check,
  Layers,
  Sparkles,
  AlertTriangle,
  Volume2
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { SpeakButton } from '@/components/speak-button'
import { LoadingState, ErrorState } from '@/components/query-state'
import { calculateNextSrs, type SrsRating } from '@/lib/srs-engine'
import { playTTS } from '@/shared/audio-tts'
import {
  playCelebration,
  playCorrect,
  playFlip,
  playWrong
} from '@/lib/sound-fx'
import { useFlashcards } from '../hooks/use-flashcards'
import type { Rating } from '../services'
import type { Vocabulary } from '@/features/vocabularies/types'

function Card({
  word,
  pending,
  flipped,
  onFlipChange,
  onRate
}: {
  word: Vocabulary
  pending: boolean
  flipped: boolean
  onFlipChange: (flipped: boolean) => void
  onRate: (rating: SrsRating) => void
}) {
  const contentId = useId()
  const meanings = useRef<HTMLSpanElement>(null)
  const dragStart = useRef<{ x: number; y: number } | null>(null)
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 })
  const [dragging, setDragging] = useState(false)

  const swipeIntent: SrsRating | null =
    !flipped
      ? null
      : dragOffset.x < -80
        ? 'again'
        : dragOffset.x > 80
          ? 'good'
          : dragOffset.y < -75
            ? 'easy'
            : null

  const previews = useMemo(() => {
    const state = {
      level: word.level || 0,
      easeFactor: word.easeFactor ?? 2.5,
      intervalHours: 0,
      reps: 0,
      lapses: word.lapses ?? 0
    }
    return {
      again: calculateNextSrs(state, 'again').intervalLabel,
      hard: calculateNextSrs(state, 'hard').intervalLabel,
      good: calculateNextSrs(state, 'good').intervalLabel,
      easy: calculateNextSrs(state, 'easy').intervalLabel
    }
  }, [word.level, word.easeFactor, word.lapses])

  const handleFlip = () => {
    if (Math.abs(dragOffset.x) > 12 || Math.abs(dragOffset.y) > 12) return
    playFlip()
    onFlipChange(!flipped)
  }

  return (
    <>
      <div
        className="flash-bezel relative select-none"
        onPointerDown={(e) => {
          if (pending) return
          dragStart.current = { x: e.clientX, y: e.clientY }
          setDragging(true)
        }}
        onPointerMove={(e) => {
          if (!dragging || !dragStart.current) return
          const dx = e.clientX - dragStart.current.x
          const dy = e.clientY - dragStart.current.y
          if (flipped) {
            setDragOffset({ x: dx, y: dy })
          }
        }}
        onPointerUp={() => {
          if (swipeIntent && flipped && !pending) {
            setDragOffset({ x: 0, y: 0 })
            setDragging(false)
            dragStart.current = null
            onRate(swipeIntent)
            return
          }
          setDragOffset({ x: 0, y: 0 })
          setDragging(false)
          dragStart.current = null
        }}
        onPointerCancel={() => {
          setDragOffset({ x: 0, y: 0 })
          setDragging(false)
          dragStart.current = null
        }}
        style={{
          transform: `translate3d(${dragOffset.x * 0.45}px, ${dragOffset.y * 0.35}px, 0) rotate(${dragOffset.x * 0.03}deg)`,
          transition: dragging ? 'none' : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
          touchAction: flipped ? 'none' : 'pan-y'
        }}
      >
        {/* Swipe Intent Overlay Indicator */}
        {swipeIntent && (
          <div
            className={`absolute top-3 left-1/2 -translate-x-1/2 z-20 px-4 py-1.5 rounded-full text-xs font-extrabold shadow-lg pointer-events-none ${
              swipeIntent === 'again'
                ? 'bg-rose-500 text-white'
                : swipeIntent === 'easy'
                  ? 'bg-emerald-500 text-white'
                  : 'bg-[#FD5F01] text-white'
            }`}
          >
            {swipeIntent === 'again'
              ? '← Quên hẳn'
              : swipeIntent === 'easy'
                ? '↑ Quá dễ!'
                : 'Nhớ rồi →'}
          </div>
        )}

        <Button
          variant="ghost"
          type="button"
          className={`flashcard ${flipped ? 'flipped' : ''}`}
          disabled={pending}
          aria-label={flipped ? 'Lật về mặt từ' : 'Lật thẻ xem nghĩa'}
          aria-pressed={flipped}
          aria-describedby={contentId}
          onClick={handleFlip}
          onKeyDown={(event) => {
            const content = meanings.current
            if (
              !flipped ||
              !content ||
              content.scrollHeight <= content.clientHeight
            )
              return
            if (event.key === 'Home' || event.key === 'End') {
              event.preventDefault()
              content.scrollTop =
                event.key === 'Home' ? 0 : content.scrollHeight
            } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
              event.preventDefault()
              content.scrollBy(0, event.key === 'ArrowUp' ? -40 : 40)
            }
          }}
        >
          <span
            className="flash-face flash-front glass-panel"
            aria-hidden={flipped}
          >
            <span className="eyebrow">THỬ NHỚ NGHĨA CỦA TỪ</span>
            {word.imageUrl && (
              <img
                src={word.imageUrl}
                alt={word.term}
                className="max-h-24 w-auto max-w-[200px] rounded-xl object-cover my-1 shadow-sm border border-border/40 pointer-events-none mx-auto"
              />
            )}
            <strong id={flipped ? undefined : contentId}>{word.term}</strong>
            <span className="flash-ipa">
              {word.phoneticReading ? `${word.phoneticReading} · ` : ''}
              {word.ipa || 'Chưa có IPA'}
            </span>
            <span className="flip-prompt">
              <RotateCcw className="icon" aria-hidden="true" />
              Chạm hoặc nhấn Space để lật thẻ
            </span>
          </span>
          <span
            className="flash-face flash-back glass-panel glass-panel--peach"
            aria-hidden={!flipped}
          >
            <span className="eyebrow">{word.term}</span>
            <span
              className="flash-meanings"
              ref={meanings}
              id={flipped ? contentId : undefined}
            >
              {word.meanings.map((m, i) => (
                <span className="flash-meaning" key={m.id || i}>
                  <strong>{m.meaningVi}</strong>
                  {(m.partOfSpeech || m.ipaOverride) && (
                    <small>
                      {m.partOfSpeech} {m.ipaOverride}
                    </small>
                  )}
                  {m.examples.map((e, j) => (
                    <span className="flash-example" key={e.id || j}>
                      {e.sentenceEn}
                      {e.sentenceVi && <small>{e.sentenceVi}</small>}
                    </span>
                  ))}
                </span>
              ))}
              {word.collocations && word.collocations.length > 0 && (
                <span className="block text-[11px] mt-1.5 text-muted-foreground">
                  Cụm từ: <strong>{word.collocations.join(' · ')}</strong>
                </span>
              )}
              {word.mnemonicNote && (
                <span className="block text-[11px] mt-1 px-2 py-1 rounded-lg bg-amber-500/15 text-amber-800 dark:text-amber-200">
                  💡 {word.mnemonicNote}
                </span>
              )}
            </span>
            <span className="flip-prompt">
              <RotateCcw className="icon" aria-hidden="true" /> Vuốt trái (Quên) · phải (Nhớ) · lên (Quá dễ)
            </span>
          </span>
        </Button>
      </div>

      <div className="flash-pronounce flex items-center justify-center gap-3">
        <SpeakButton
          term={word.term}
          audioUrl={word.audioUrl}
          language={word.language}
          text="Nghe phát âm [R]"
        />
      </div>

      <div
        className={`grid grid-cols-2 sm:grid-cols-4 gap-2 max-w-xl mx-auto w-full mt-3 transition-opacity ${
          flipped ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={() => onRate('again')}
          className="h-auto py-2.5 px-3 rounded-2xl border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 dark:text-rose-300 flex flex-col gap-0.5 cursor-pointer"
        >
          <span className="text-xs font-bold">[1] Quên hẳn</span>
          <span className="text-[10px] opacity-80">{previews.again}</span>
        </Button>

        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={() => onRate('hard')}
          className="h-auto py-2.5 px-3 rounded-2xl border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 flex flex-col gap-0.5 cursor-pointer"
        >
          <span className="text-xs font-bold">[2] Khó</span>
          <span className="text-[10px] opacity-80">{previews.hard}</span>
        </Button>

        <Button
          type="button"
          disabled={pending}
          onClick={() => onRate('good')}
          className="h-auto py-2.5 px-3 rounded-2xl bg-[#FD5F01] hover:bg-[#e05401] text-white shadow-sm flex flex-col gap-0.5 cursor-pointer"
        >
          <span className="text-xs font-bold flex items-center gap-1">
            <Check className="w-3.5 h-3.5" />
            [3] Nhớ
          </span>
          <span className="text-[10px] opacity-90">{previews.good}</span>
        </Button>

        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={() => onRate('easy')}
          className="h-auto py-2.5 px-3 rounded-2xl border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 flex flex-col gap-0.5 cursor-pointer"
        >
          <span className="text-xs font-bold">[4] Quá dễ</span>
          <span className="text-[10px] opacity-80">{previews.easy}</span>
        </Button>
      </div>
    </>
  )
}

export function FlashcardStudy({ level }: { level?: number }) {
  const [page, setPage] = useState(1)
  const [flipped, setFlipped] = useState(false)
  const [updateSrs, setUpdateSrs] = useState(true)
  const [autoPlay, setAutoPlay] = useState(false)
  const [finished, setFinished] = useState(false)
  const [ratings, setRatings] = useState<Record<string, Rating>>({})
  const sending = useRef(false)
  const { query, rate } = useFlashcards(page, level)
  const word = query.data?.items[0]
  const total = query.data?.totalItems || 0

  useEffect(() => {
    if (autoPlay && flipped && word) {
      void playTTS(word.term, word.language || 'en').catch(() => {})
    }
  }, [autoPlay, flipped, word])

  const move = (delta: number) => {
    if (!sending.current) {
      setFlipped(false)
      setPage(Math.max(1, Math.min(total, page + delta)))
    }
  }

  const submitRating = (rating: SrsRating) => {
    if (!word || sending.current) return
    sending.current = true
    if (rating === 'again' || rating === 'hard') playWrong()
    else playCorrect(rating === 'easy' ? 3 : 1)

    rate.mutate(
      {
        id: word.id,
        meaningId: word.meanings[0]?.id,
        rating,
        updateSrs
      },
      {
        onSuccess: () => {
          setRatings((old) => ({
            ...old,
            [word.meanings[0]?.id ?? word.id]: rating
          }))
          setFlipped(false)
          if (page < total) {
            setPage(page + 1)
          } else {
            playCelebration()
            setFinished(true)
          }
        },
        onSettled: () => {
          sending.current = false
        }
      }
    )
  }

  if (finished) {
    const vals = Object.values(ratings)
    const rememberedCount = vals.filter(
      (r) => r === 'good' || r === 'easy' || r === 'remembered'
    ).length
    const forgottenCount = vals.filter(
      (r) => r === 'again' || r === 'hard' || r === 'forgotten'
    ).length

    return (
      <section className="result-page glass-panel">
        <div className="result-emblem">
          <Layers className="icon" aria-hidden="true" />
        </div>
        <h2>Đã kết thúc lượt ôn Flashcard</h2>
        <p>Kết quả tự đánh giá & XP trong lượt ôn này.</p>
        <div className="result-metrics glass-inset">
          <div>
            <strong>{rememberedCount}</strong>
            <span>thẻ đã nhớ / dễ</span>
          </div>
          <div>
            <strong>{forgottenCount}</strong>
            <span>thẻ cần ôn thêm</span>
          </div>
          <div>
            <strong>+{vals.length * 5} XP</strong>
            <span>điểm thưởng hôm nay</span>
          </div>
        </div>
        <Button
          className="btn btn-primary cursor-pointer"
          onClick={() => {
            setPage(1)
            setRatings({})
            setFinished(false)
          }}
        >
          Ôn lại bộ thẻ
        </Button>
        <p className="proposal-caption">
          {updateSrs
            ? 'Level và lịch Thời điểm vàng của các thẻ đã được cập nhật tự động theo FSRS-lite.'
            : 'Chế độ ôn tự do đang bật: Level và lịch ôn được giữ nguyên.'}
        </p>
      </section>
    )
  }

  return (
    <div
      className="flashcard-workspace"
      tabIndex={-1}
      onKeyDown={(e) => {
        if (
          e.altKey ||
          e.ctrlKey ||
          e.metaKey ||
          e.target instanceof HTMLSelectElement ||
          e.target instanceof HTMLInputElement
        )
          return
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault()
          move(e.key === 'ArrowLeft' ? -1 : 1)
        } else if (e.code === 'Space') {
          e.preventDefault()
          playFlip()
          setFlipped((f) => !f)
        } else if ((e.key === 'r' || e.key === 'R') && word) {
          e.preventDefault()
          void playTTS(word.term, word.language || 'en').catch(() => {})
        } else if (flipped && word) {
          if (e.key === '1') submitRating('again')
          else if (e.key === '2') submitRating('hard')
          else if (e.key === '3') submitRating('good')
          else if (e.key === '4') submitRating('easy')
        }
      }}
    >
      {/* Quick Study Preferences */}
      <div className="flex flex-wrap items-center justify-center gap-4 mb-3 text-xs text-muted-foreground">
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <Checkbox
            checked={updateSrs}
            onCheckedChange={(v) => setUpdateSrs(v === true)}
          />
          <Sparkles className="w-3.5 h-3.5 text-[#FD5F01]" />
          Cập nhật lịch Thời điểm vàng (SRS)
        </label>
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <Checkbox
            checked={autoPlay}
            onCheckedChange={(v) => setAutoPlay(v === true)}
          />
          <Volume2 className="w-3.5 h-3.5 text-[#FD5F01]" />
          Tự phát âm khi lật thẻ
        </label>
      </div>

      {query.isPending ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState error={query.error} retry={() => void query.refetch()} />
      ) : word ? (
        <>
          <div className="flash-top">
            <span aria-live="polite">
              {String(page).padStart(2, '0')}{' '}
              <span className="muted">/ {total}</span>
            </span>
            <div className="flex items-center gap-2">
              {word.isLeech && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-600 dark:text-rose-400">
                  <AlertTriangle className="w-3 h-3" />
                  Khó nhớ
                </span>
              )}
              <span className={`level-tag level-${word.level}`}>
                <span />
                {word.level ? `Level ${word.level}` : 'Chưa học'}
              </span>
            </div>
          </div>

          <Card
            key={word.meanings[0]?.id ?? word.id}
            word={word}
            flipped={flipped}
            onFlipChange={setFlipped}
            pending={rate.isPending}
            onRate={submitRating}
          />

          <div className="flash-controls">
            <Button
              variant="ghost"
              className="icon-button"
              aria-label="Thẻ trước"
              disabled={page === 1 || rate.isPending}
              onClick={() => move(-1)}
            >
              <ArrowLeft className="icon" />
            </Button>
            <div className="flash-dots" aria-hidden="true">
              {Array.from(
                {
                  length: Math.min(total, page + 3) - Math.max(1, page - 3) + 1
                },
                (_, i) => {
                  const position = Math.max(1, page - 3) + i
                  return (
                    <i
                      key={position}
                      className={position === page ? 'active' : undefined}
                    />
                  )
                }
              )}
            </div>
            <Button
              variant="ghost"
              className="icon-button"
              aria-label="Thẻ tiếp theo"
              disabled={page === total || rate.isPending}
              onClick={() => move(1)}
            >
              <ArrowRight className="icon" />
            </Button>
          </div>
          <div className="form-actions">
            <Button
              className="btn btn-secondary"
              disabled={rate.isPending}
              onClick={() => {
                playCelebration()
                setFinished(true)
              }}
            >
              Kết thúc lượt ôn
            </Button>
          </div>
        </>
      ) : (
        <section className="empty-state glass-panel">
          <h2>{total ? 'Bộ thẻ đã thay đổi' : 'Chưa có thẻ ở cấp độ này'}</h2>
          <p>Chọn cấp độ khác hoặc thêm từ vào Kho từ vựng.</p>
          {page > 1 && <Button onClick={() => setPage(1)}>Về thẻ đầu</Button>}
        </section>
      )}
      <p className="proposal-caption">
        Mẹo: Lật thẻ rồi vuốt Trái (Quên) / Phải (Nhớ) / Lên (Quá dễ), hoặc bấm <kbd>Space</kbd>, <kbd>1–4</kbd>, <kbd>R</kbd>.
      </p>
    </div>
  )
}
