import { useEffect, useMemo, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import {
  BookMarked,
  Sparkles,
  Volume2,
  Square,
  BookmarkPlus,
  FileText,
  CheckCircle2
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { SpeakButton } from '@/components/speak-button'
import { useVocabularies } from '@/features/vocabularies/hooks/use-vocabularies'
import { useWordDialog } from '@/features/vocabularies/hooks/use-word-dialog'
import vocabularyService from '@/features/vocabularies/services'
import { lookupWordOnline, type EnrichedWordResult } from '@/lib/dictionary-enrich'
import {
  computeReaderCoverage,
  splitIntoSentences,
  tokenizeForReader,
  type ReaderToken,
  type ReaderVocabRef
} from '@/lib/reader-utils'
import { queryKeys } from '@/lib/query-keys'
import { useLanguageStore, SUPPORTED_LANGUAGES } from '@/lib/zustand/language.store'
import { playCorrect, playTap } from '@/lib/sound-fx'
import { playTTS } from '@/shared/audio-tts'
import { SAMPLE_PASSAGES } from '@/features/reader/sample-passages'

export default function ReaderPage() {
  const client = useQueryClient()
  const dialog = useWordDialog()
  const { currentLanguage } = useLanguageStore()
  const activeLang =
    SUPPORTED_LANGUAGES.find((l) => l.code === currentLanguage) ||
    SUPPORTED_LANGUAGES[0]

  const passages = SAMPLE_PASSAGES[currentLanguage] || SAMPLE_PASSAGES.en
  const [sourceMode, setSourceMode] = useState<'samples' | 'custom'>('samples')
  const [selectedPassageId, setSelectedPassageId] = useState(passages[0]?.id || '')
  const [customText, setCustomText] = useState('')
  const [showTranslation, setShowTranslation] = useState(false)
  const [selectedToken, setSelectedToken] = useState<ReaderToken | null>(null)
  const [lookupResult, setLookupResult] = useState<EnrichedWordResult | null>(null)
  const [lookingUp, setLookingUp] = useState(false)
  const [savingWord, setSavingWord] = useState(false)
  const [readingAloud, setReadingAloud] = useState(false)
  const [activeSentence, setActiveSentence] = useState('')
  const audioRunRef = useRef(0)

  const activeSample =
    passages.find((p) => p.id === selectedPassageId) || passages[0]

  const activeText =
    sourceMode === 'custom' && customText.trim()
      ? customText
      : activeSample?.text || ''

  const vocabQuery = useVocabularies({
    language: currentLanguage,
    page: 1,
    pageSize: 200
  })

  const vocabRefs = useMemo<ReaderVocabRef[]>(
    () =>
      (vocabQuery.data?.items || []).map((v) => ({
        id: v.id,
        term: v.term,
        level: v.level,
        meaningVi: v.meanings[0]?.meaningVi || '',
        mnemonicNote: v.mnemonicNote,
        collocations: v.collocations
      })),
    [vocabQuery.data?.items]
  )

  const tokens = useMemo(
    () => tokenizeForReader(activeText, vocabRefs, currentLanguage),
    [activeText, vocabRefs, currentLanguage]
  )

  const coverage = useMemo(() => computeReaderCoverage(tokens), [tokens])

  useEffect(() => {
    return () => {
      audioRunRef.current += 1
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  const handleTokenClick = async (token: ReaderToken) => {
    if (!token.isWord) return
    playTap()
    setSelectedToken(token)
    setLookupResult(null)
    if (token.match) return

    setLookingUp(true)
    try {
      const hits = await lookupWordOnline(token.text, currentLanguage)
      setLookupResult(hits[0] || null)
    } catch {
      setLookupResult(null)
    } finally {
      setLookingUp(false)
    }
  }

  const handleSaveMinedWord = async () => {
    if (!selectedToken) return
    const term = lookupResult?.term || selectedToken.text.trim()
    const meaningVi =
      lookupResult?.senses[0]?.meaningVi ||
      prompt(`Nhập nghĩa tiếng Việt cho "${term}":`) ||
      ''
    if (!meaningVi.trim()) return

    setSavingWord(true)
    try {
      const sentence = selectedToken.sentence || ''
      const regexSafe = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const hasTerm = new RegExp(regexSafe, 'i').test(sentence)
      await vocabularyService.save({
        data: {
          term,
          language: currentLanguage,
          phoneticReading: lookupResult?.phoneticReading || null,
          ipa: lookupResult?.ipa || null,
          audioUrl: lookupResult?.audioUrl || null,
          imageUrl: lookupResult?.imageUrl || null,
          meanings: [
            {
              meaningVi: meaningVi.trim(),
              partOfSpeech: lookupResult?.senses[0]?.partOfSpeech || null,
              ipaOverride: null,
              examples: sentence
                ? [
                    {
                      sentenceEn: sentence,
                      sentenceVi: null,
                      clozeSentenceEn: hasTerm
                        ? sentence.replace(new RegExp(regexSafe, 'i'), '________')
                        : null,
                      clozeAnswer: hasTerm ? term : null,
                      clozeConfirmed: hasTerm
                    }
                  ]
                : []
            }
          ]
        }
      })
      playCorrect(2)
      await Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.vocabularies }),
        client.invalidateQueries({ queryKey: ['dashboard'] })
      ])
      toast.success(`Đã lưu "${term}" + câu ngữ cảnh vào kho!`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể lưu từ.')
    } finally {
      setSavingWord(false)
    }
  }

  const toggleShadowRead = async () => {
    if (readingAloud) {
      audioRunRef.current += 1
      setReadingAloud(false)
      setActiveSentence('')
      window.speechSynthesis?.cancel()
      return
    }
    const sentences = splitIntoSentences(activeText)
    if (!sentences.length) return

    const runId = ++audioRunRef.current
    setReadingAloud(true)
    for (const s of sentences) {
      if (audioRunRef.current !== runId) break
      setActiveSentence(s)
      try {
        await playTTS(s, currentLanguage, 0.92)
      } catch {
        break
      }
    }
    if (audioRunRef.current === runId) {
      setReadingAloud(false)
      setActiveSentence('')
    }
  }

  const tokenHighlightClass = (token: ReaderToken) => {
    if (!token.match) {
      return 'hover:bg-[#FD5F01]/15 hover:text-[#FD5F01] rounded px-0.5 transition-colors cursor-pointer'
    }
    if (token.match.level >= 4) {
      return 'bg-emerald-500/15 border-b-2 border-emerald-500/60 text-foreground rounded px-0.5 cursor-pointer'
    }
    if (token.match.level >= 1) {
      return 'bg-amber-500/15 border-b-2 border-amber-500/70 text-foreground rounded px-0.5 cursor-pointer'
    }
    return 'bg-sky-500/15 border-b-2 border-sky-500/70 text-foreground rounded px-0.5 cursor-pointer'
  }

  return (
    <div className="space-y-5">
      <div className="page-heading flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2">
            <BookMarked className="w-6 h-6 text-[#FD5F01]" />
            Đọc hiểu Ngữ cảnh (Sentence Mining i+1)
          </h1>
          <p>
            Chạm vào bất kỳ từ nào để tra nghĩa tức thì và lưu kèm câu gốc ({activeLang.flag} {activeLang.label})
          </p>
        </div>

        <div className="flex p-1 rounded-xl bg-card/80 border border-border/60 text-xs">
          <button
            type="button"
            onClick={() => setSourceMode('samples')}
            className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
              sourceMode === 'samples'
                ? 'bg-[#FD5F01] text-white'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Bài đọc mẫu
          </button>
          <button
            type="button"
            onClick={() => setSourceMode('custom')}
            className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer flex items-center gap-1 ${
              sourceMode === 'custom'
                ? 'bg-[#FD5F01] text-white'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Dán văn bản riêng
          </button>
        </div>
      </div>

      {sourceMode === 'samples' ? (
        <div className="flex flex-wrap gap-2">
          {passages.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setSelectedPassageId(p.id)
                setSelectedToken(null)
              }}
              className={`px-3.5 py-2 rounded-2xl text-xs font-semibold border cursor-pointer transition-all ${
                activeSample?.id === p.id
                  ? 'bg-[#FD5F01]/12 border-[#FD5F01] text-[#FD5F01]'
                  : 'bg-card/70 border-border/60 text-muted-foreground hover:text-foreground'
              }`}
            >
              {p.title} · <span className="opacity-75">{p.level}</span>
            </button>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl p-4 bg-card/75 border border-border/60 space-y-2">
          <label className="text-xs font-semibold text-muted-foreground block">
            Dán đoạn báo, truyện ngắn hoặc phụ đề bạn đang đọc:
          </label>
          <Textarea
            rows={4}
            value={customText}
            onChange={(e) => setCustomText(e.target.value)}
            placeholder="Dán đoạn văn tiếng Anh / Nhật / Tây Ban Nha / Ý tại đây..."
            className="glass-control text-sm"
          />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Reading Pane */}
        <section className="lg:col-span-8 rounded-3xl p-6 bg-card/80 backdrop-blur-xl border border-border/70 shadow-lg space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border/40">
            <div className="flex items-center gap-3 text-xs">
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold">
                Đã biết {coverage.knownWords}/{coverage.totalWords} từ ({coverage.coveragePercent}%)
              </span>
              {activeSentence && (
                <span className="text-[11px] text-[#FD5F01] font-semibold animate-pulse">
                  🔊 Đang đọc câu…
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {sourceMode === 'samples' && activeSample?.translationVi && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowTranslation((v) => !v)}
                  className="rounded-xl text-xs cursor-pointer"
                >
                  {showTranslation ? 'Ẩn bản dịch' : 'Xem bản dịch'}
                </Button>
              )}
              <Button
                type="button"
                size="sm"
                onClick={() => void toggleShadowRead()}
                className="rounded-xl bg-[#FD5F01] hover:bg-[#e05401] text-white text-xs gap-1.5 cursor-pointer"
              >
                {readingAloud ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-white" />
                    Dừng đọc
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5" />
                    Nghe cả bài (Shadowing)
                  </>
                )}
              </Button>
            </div>
          </div>

          <div className="text-base sm:text-lg leading-loose tracking-wide font-medium text-foreground select-text">
            {tokens.map((token, idx) =>
              token.isWord ? (
                <span
                  key={`${idx}-${token.text}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => void handleTokenClick(token)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      void handleTokenClick(token)
                    }
                  }}
                  className={`${tokenHighlightClass(token)} ${
                    activeSentence && token.sentence === activeSentence
                      ? 'ring-2 ring-[#FD5F01]/40'
                      : ''
                  }`}
                >
                  {token.text}
                </span>
              ) : (
                <span key={`${idx}-sep`}>{token.text}</span>
              )
            )}
          </div>

          {showTranslation && sourceMode === 'samples' && activeSample && (
            <div className="p-4 rounded-2xl bg-muted/50 border border-border/50 text-xs sm:text-sm text-muted-foreground leading-relaxed">
              <strong className="text-foreground block mb-1">Dịch tham khảo:</strong>
              {activeSample.translationVi}
            </div>
          )}

          <div className="pt-3 border-t border-border/40 flex flex-wrap gap-3 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-sky-500/20 border-b-2 border-sky-500" />
              Chưa học (L0)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-amber-500/20 border-b-2 border-amber-500" />
              Đang nhớ (L1–L3)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-emerald-500/20 border-b-2 border-emerald-500" />
              Thành thạo (L4–L5)
            </span>
          </div>
        </section>

        {/* Word Inspector / Quick Mine Card */}
        <aside className="lg:col-span-4 rounded-3xl p-5 bg-card/85 backdrop-blur-xl border border-border/70 shadow-lg space-y-4 sticky top-4">
          <div className="flex items-center gap-2 text-sm font-bold text-foreground">
            <Sparkles className="w-4 h-4 text-[#FD5F01]" />
            Tra & Lưu Ngữ Cảnh
          </div>

          {!selectedToken ? (
            <p className="text-xs text-muted-foreground leading-relaxed py-6 text-center">
              Chạm vào một từ bất kỳ bên trái để xem nghĩa, nghe phát âm hoặc lưu ngay kèm câu ví dụ thực tế vào kho SRS của bạn.
            </p>
          ) : selectedToken.match ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <strong className="text-xl text-foreground">{selectedToken.match.term}</strong>
                <SpeakButton term={selectedToken.match.term} language={currentLanguage} />
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Đã có trong kho · Level {selectedToken.match.level}
              </span>
              <p className="text-sm font-semibold text-[#FD5F01]">
                {selectedToken.match.meaningVi}
              </p>
              {selectedToken.match.mnemonicNote && (
                <p className="text-xs p-2.5 rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-300">
                  💡 {selectedToken.match.mnemonicNote}
                </p>
              )}
              <Button
                type="button"
                variant="outline"
                className="w-full rounded-xl text-xs cursor-pointer"
                onClick={() => dialog.openDetail(selectedToken.match!.id)}
              >
                Mở chi tiết & Mẹo nhớ
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <strong className="text-xl text-foreground">{selectedToken.text}</strong>
                <SpeakButton term={selectedToken.text} language={currentLanguage} />
              </div>

              {lookingUp ? (
                <p className="text-xs text-muted-foreground animate-pulse">
                  Đang tra từ điển thông minh…
                </p>
              ) : lookupResult ? (
                <div className="space-y-2 text-xs">
                  {lookupResult.ipa && (
                    <span className="text-muted-foreground block">{lookupResult.ipa}</span>
                  )}
                  <p className="text-sm font-bold text-[#FD5F01]">
                    {lookupResult.senses[0]?.meaningVi}
                  </p>
                  {lookupResult.senses[0]?.definitionSrc && (
                    <p className="text-muted-foreground">
                      {lookupResult.senses[0].definitionSrc}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Chưa có gợi ý tự động — bấm nút bên dưới để tự nhập nghĩa tiếng Việt.
                </p>
              )}

              {selectedToken.sentence && (
                <blockquote className="p-2.5 rounded-xl bg-muted/50 border-l-2 border-[#FD5F01] text-xs italic text-muted-foreground">
                  "{selectedToken.sentence}"
                </blockquote>
              )}

              <Button
                type="button"
                disabled={savingWord || lookingUp}
                onClick={() => void handleSaveMinedWord()}
                className="w-full h-10 rounded-xl bg-[#FD5F01] hover:bg-[#e05401] text-white text-xs font-bold gap-1.5 cursor-pointer"
              >
                <BookmarkPlus className="w-4 h-4" />
                {savingWord ? 'Đang lưu…' : 'Lưu từ + câu ngữ cảnh vào kho'}
              </Button>
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
