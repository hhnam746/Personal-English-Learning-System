import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Sparkles, BookmarkPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { SpeakButton } from '@/components/speak-button'
import {
  lookupWordOnline,
  type EnrichedWordResult
} from '@/lib/dictionary-enrich'
import {
  SUPPORTED_LANGUAGES,
  useLanguageStore
} from '@/lib/zustand/language.store'
import type { VocabularyInput } from '../types'
import { partOfSpeechLabel } from '../part-of-speech'
import { useVocabularyMutations } from '../hooks/use-vocabulary-mutations'

const PART_MAP: Record<string, string> = {
  N: 'noun',
  n: 'noun',
  V: 'verb',
  A: 'adjective',
  adj: 'adjective',
  D: 'adverb',
  adv: 'adverb',
  idiom: 'phrase'
}

export function DictionaryLookup({
  initialTerm = '',
  onChoose,
  onManual,
  onDirtyChange
}: {
  initialTerm?: string
  onChoose: (draft: VocabularyInput) => void
  onManual: (term: string) => void
  onDirtyChange: (dirty: boolean) => void
}) {
  const { currentLanguage } = useLanguageStore()
  const activeLang =
    SUPPORTED_LANGUAGES.find((l) => l.code === currentLanguage) ||
    SUPPORTED_LANGUAGES[0]
  const { save } = useVocabularyMutations()

  const [text, setText] = useState(initialTerm)
  const [query, setQuery] = useState(initialTerm.trim())
  const [selectedWord, setSelectedWord] = useState<EnrichedWordResult | null>(null)
  const [selectedSenses, setSelectedSenses] = useState<string[]>([])

  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(text.trim()), 260)
    return () => window.clearTimeout(timer)
  }, [text])

  const search = useQuery({
    queryKey: ['dictionary', 'online', currentLanguage, query],
    enabled: query.length > 0 && !selectedWord,
    queryFn: ({ signal }) => lookupWordOnline(query, currentLanguage, signal),
    staleTime: 60_000,
    retry: false
  })

  useEffect(() => {
    onDirtyChange(selectedSenses.length > 0)
    return () => onDirtyChange(false)
  }, [selectedSenses.length, onDirtyChange])

  const results = search.data || []

  const buildDraft = (): VocabularyInput | null => {
    if (!selectedWord) return null
    const chosen = selectedWord.senses.filter((s) =>
      selectedSenses.includes(s.id)
    )
    if (!chosen.length) return null

    return {
      term: selectedWord.term,
      language: selectedWord.language,
      phoneticReading: selectedWord.phoneticReading,
      ipa: selectedWord.ipa,
      audioUrl: selectedWord.audioUrl,
      imageUrl: selectedWord.imageUrl,
      meanings: chosen.map((sense) => ({
        meaningVi: sense.meaningVi,
        partOfSpeech: sense.partOfSpeech
          ? (PART_MAP[sense.partOfSpeech] ?? sense.partOfSpeech)
          : null,
        ipaOverride: null,
        examples: sense.examples.map((sentenceEn) => ({
          sentenceEn,
          sentenceVi: null,
          clozeSentenceEn: sentenceEn.toLowerCase().includes(selectedWord.term.toLowerCase())
            ? sentenceEn.replace(new RegExp(selectedWord.term, 'gi'), '________')
            : null,
          clozeAnswer: sentenceEn.toLowerCase().includes(selectedWord.term.toLowerCase())
            ? selectedWord.term
            : null
        }))
      }))
    }
  }

  const selectEntry = (entry: EnrichedWordResult) => {
    setSelectedWord(entry)
    setSelectedSenses(entry.senses[0] ? [entry.senses[0].id] : [])
  }

  return (
    <div className="word-form-main">
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>
          Tự động tra nghĩa, phiên âm & ví dụ ({activeLang.flag} {activeLang.label})
        </span>
      </div>

      <Input
        id="term"
        aria-label={`Tra từ ${activeLang.label}`}
        className="glass-control"
        placeholder={
          currentLanguage === 'ja'
            ? 'Ví dụ: 猫 hoặc 食べる'
            : currentLanguage === 'es'
              ? 'Ví dụ: gracias, amigo'
              : currentLanguage === 'it'
                ? 'Ví dụ: grazie, amore'
                : 'Ví dụ: resilient, serendipity'
        }
        value={selectedWord?.term ?? text}
        maxLength={255}
        onChange={(event) => {
          setText(event.currentTarget.value)
          setSelectedWord(null)
          setSelectedSenses([])
        }}
      />

      {!selectedWord && (
        <div className="glass-inset min-h-44 max-h-56 overflow-y-auto p-2 space-y-1.5">
          {!text.trim() ? (
            <p className="muted grid h-40 place-items-center text-center text-xs px-4">
              Gõ từ bất kỳ để tự động lấy nghĩa tiếng Việt, phiên âm IPA/Kana và phát âm.
            </p>
          ) : search.isPending || query !== text.trim() ? (
            <p className="muted grid h-40 place-items-center text-center text-xs" role="status">
              <span className="inline-flex items-center gap-2">
                <Sparkles className="w-4 h-4 animate-spin text-[#FD5F01]" />
                Đang tra từ điển thông minh…
              </span>
            </p>
          ) : results.length > 0 ? (
            results.map((item) => (
              <button
                key={`${item.language}-${item.term}`}
                type="button"
                onClick={() => selectEntry(item)}
                className="w-full text-left rounded-xl p-2.5 hover:bg-accent/60 border border-transparent hover:border-border/60 transition-all flex items-start justify-between gap-3 cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <strong className="font-semibold text-sm">{item.term}</strong>
                    {item.ipa && (
                      <span className="text-xs text-muted-foreground">{item.ipa}</span>
                    )}
                    {item.phoneticReading && (
                      <span className="text-xs text-muted-foreground">
                        {item.phoneticReading}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                    {item.senses.map((s) => s.meaningVi).join(' · ')}
                  </p>
                </div>
                <span className="text-[11px] font-semibold text-[#FD5F01] shrink-0">
                  Chọn →
                </span>
              </button>
            ))
          ) : (
            <p className="muted grid h-40 place-items-center text-center text-xs px-4" role="status">
              Chưa tìm thấy gợi ý trực tuyến. Bạn có thể bấm "Nhập thủ công" bên dưới.
            </p>
          )}
        </div>
      )}

      {selectedWord && (
        <fieldset className="word-form-main">
          <div className="flex items-center justify-between gap-2">
            <div>
              <strong className="text-base">{selectedWord.term}</strong>
              {selectedWord.ipa && (
                <span className="muted ml-2 text-xs">{selectedWord.ipa}</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <SpeakButton
                term={selectedWord.term}
                audioUrl={selectedWord.audioUrl}
                language={selectedWord.language}
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSelectedWord(null)
                  setSelectedSenses([])
                }}
              >
                Tra từ khác
              </Button>
            </div>
          </div>

          <legend className="text-xs text-muted-foreground mb-1">
            Chọn các nghĩa muốn lưu vào kho
          </legend>

          {selectedWord.senses.map((sense) => {
            const isSelected = selectedSenses.includes(sense.id)
            return (
              <label
                key={sense.id}
                className="glass-inset flex items-start gap-3 p-3 cursor-pointer"
                data-selected={isSelected}
              >
                <Checkbox
                  checked={isSelected}
                  onCheckedChange={(checked) =>
                    setSelectedSenses((ids) =>
                      checked === true
                        ? [...ids, sense.id]
                        : ids.filter((id) => id !== sense.id)
                    )
                  }
                />
                <span className="text-sm">
                  <strong className="block font-medium">{sense.meaningVi}</strong>
                  {sense.definitionSrc && (
                    <small className="muted block">{sense.definitionSrc}</small>
                  )}
                  {sense.partOfSpeech && (
                    <small className="muted block">
                      {partOfSpeechLabel(
                        PART_MAP[sense.partOfSpeech] ?? sense.partOfSpeech
                      )}
                    </small>
                  )}
                  {sense.examples[0] && (
                    <small className="muted block italic">"{sense.examples[0]}"</small>
                  )}
                </span>
              </label>
            )
          })}
        </fieldset>
      )}

      <div className="form-actions flex-wrap gap-2">
        <Button
          type="button"
          className="btn btn-secondary"
          onClick={() => onManual(selectedWord?.term ?? text)}
        >
          Nhập thủ công
        </Button>
        {selectedWord && (
          <>
            <Button
              type="button"
              className="btn btn-secondary"
              disabled={!selectedSenses.length}
              onClick={() => {
                const draft = buildDraft()
                if (draft) onChoose(draft)
              }}
            >
              Chỉnh sửa chi tiết
            </Button>
            <Button
              type="button"
              className="btn btn-primary"
              disabled={!selectedSenses.length || save.isPending}
              onClick={async () => {
                const draft = buildDraft()
                if (!draft) return
                await save.mutateAsync({ data: draft })
                setText('')
                setSelectedWord(null)
                setSelectedSenses([])
              }}
            >
              <BookmarkPlus className="w-4 h-4 mr-1" />
              Lưu nhanh vào kho
            </Button>
          </>
        )}
      </div>
    </div>
  )
}
