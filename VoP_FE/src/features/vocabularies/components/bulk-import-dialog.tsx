import { useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Layers, FileText, Sparkles, Check, Upload, BookOpen } from 'lucide-react'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { queryKeys } from '@/lib/query-keys'
import {
  SUPPORTED_LANGUAGES,
  useLanguageStore
} from '@/lib/zustand/language.store'
import { useVocabularies } from '../hooks/use-vocabularies'
import {
  TOPIC_DECKS,
  type CefrLevelTag,
  type TopicDeck
} from '../data/starter-decks'
import vocabularyService from '../services'
import type { VocabularyInput } from '../types'

interface BulkImportDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const CEFR_FILTERS: { key: 'ALL' | CefrLevelTag; label: string }[] = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'A1-A2', label: 'A1–A2' },
  { key: 'B1', label: 'B1' },
  { key: 'B2', label: 'B2' },
  { key: 'C1', label: 'C1' },
  { key: 'B2-C1', label: 'B2–C1' }
]

function parseBulkLines(raw: string, language: string): VocabularyInput[] {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)

  const items: VocabularyInput[] = []
  for (const line of lines) {
    const parts = line.includes('|')
      ? line.split('|')
      : line.includes('\t')
        ? line.split('\t')
        : line.split(' - ')

    const term = parts[0]?.trim()
    const meaningVi = parts[1]?.trim()
    const example = parts[2]?.trim()
    if (!term || !meaningVi) continue

    items.push({
      term,
      language,
      ipa: null,
      audioUrl: null,
      meanings: [
        {
          meaningVi,
          partOfSpeech: null,
          ipaOverride: null,
          examples: example
            ? [
                {
                  sentenceEn: example,
                  sentenceVi: null,
                  clozeSentenceEn: example.toLowerCase().includes(term.toLowerCase())
                    ? example.replace(new RegExp(term, 'gi'), '________')
                    : null,
                  clozeAnswer: example.toLowerCase().includes(term.toLowerCase())
                    ? term
                    : null
                }
              ]
            : []
        }
      ]
    })
  }
  return items
}

export function BulkImportDialog({ open, onOpenChange }: BulkImportDialogProps) {
  const client = useQueryClient()
  const { currentLanguage } = useLanguageStore()
  const activeLang =
    SUPPORTED_LANGUAGES.find((l) => l.code === currentLanguage) ||
    SUPPORTED_LANGUAGES[0]

  const allDecks = TOPIC_DECKS[currentLanguage] || []
  const [cefrFilter, setCefrFilter] = useState<'ALL' | CefrLevelTag>('ALL')
  const [tab, setTab] = useState<'topics' | 'paste'>('topics')
  const [activeDeckId, setActiveDeckId] = useState<string>(allDecks[0]?.id || '')
  const [selectedTerms, setSelectedTerms] = useState<Record<string, boolean>>({})
  const [rawText, setRawText] = useState('')
  const [importing, setImporting] = useState(false)

  const existingQuery = useVocabularies(
    { language: currentLanguage, page: 1, pageSize: 500 },
    open
  )

  const savedSet = useMemo(() => {
    const set = new Set<string>()
    for (const v of existingQuery.data?.items || []) {
      set.add(v.term.trim().toLowerCase())
    }
    return set
  }, [existingQuery.data?.items])

  const filteredDecks = useMemo(() => {
    if (cefrFilter === 'ALL') return allDecks
    return allDecks.filter((d) => d.cefr === cefrFilter)
  }, [allDecks, cefrFilter])

  const activeDeck: TopicDeck | undefined =
    filteredDecks.find((d) => d.id === activeDeckId) || filteredDecks[0]

  const parsedItems = useMemo(
    () => parseBulkLines(rawText, currentLanguage),
    [rawText, currentLanguage]
  )

  const refreshAll = async () => {
    await Promise.all([
      client.invalidateQueries({ queryKey: queryKeys.vocabularies }),
      client.invalidateQueries({ queryKey: ['dashboard'] }),
      client.invalidateQueries({ queryKey: ['flashcards'] })
    ])
  }

  const handleImportItems = async (itemsToImport: VocabularyInput[]) => {
    if (!itemsToImport.length) {
      toast.info('Tất cả từ trong lựa chọn này đã có sẵn trong kho của bạn!')
      return
    }
    setImporting(true)
    try {
      const { added, skipped } = await vocabularyService.saveMany(itemsToImport)
      await refreshAll()
      toast.success(
        `Đã nạp ${added} từ mới vào kho${skipped ? ` (bỏ qua ${skipped} từ đã có)` : ''}!`
      )
      onOpenChange(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể nạp bộ từ.')
    } finally {
      setImporting(false)
    }
  }

  const handleImportPaste = async () => {
    if (!parsedItems.length) {
      toast.info('Chưa nhận diện được dòng hợp lệ. Hãy nhập theo mẫu: từ | nghĩa')
      return
    }
    setImporting(true)
    try {
      const { added, skipped } = await vocabularyService.saveMany(parsedItems)
      await refreshAll()
      toast.success(
        `Đã import ${added} từ mới${skipped ? ` (bỏ qua ${skipped} từ trùng)` : ''}!`
      )
      setRawText('')
      onOpenChange(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể import danh sách từ.')
    } finally {
      setImporting(false)
    }
  }

  const unimportedInDeck = useMemo(
    () =>
      (activeDeck?.items || []).filter(
        (item) => !savedSet.has(item.term.trim().toLowerCase())
      ),
    [activeDeck, savedSet]
  )

  const totalCatalogWords = useMemo(
    () => allDecks.reduce((acc, d) => acc + d.items.length, 0),
    [allDecks]
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[88vh] overflow-y-auto glass-panel">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#FD5F01]" />
            Thư viện Khóa học A1–C1 & Import ({activeLang.flag} {activeLang.label})
          </DialogTitle>
          <DialogDescription>
            {totalCatalogWords} từ vựng chuẩn lộ trình từ căn bản tới nâng cao B2–C1, hoặc dán danh sách từ bên ngoài.
          </DialogDescription>
        </DialogHeader>

        <div className="flex p-1 rounded-xl bg-muted/60 border border-border/60 mb-2">
          <button
            type="button"
            onClick={() => setTab('topics')}
            className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
              tab === 'topics'
                ? 'bg-[#FD5F01] text-white shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Khóa học theo trình độ ({totalCatalogWords} từ)
          </button>
          <button
            type="button"
            onClick={() => setTab('paste')}
            className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
              tab === 'paste'
                ? 'bg-[#FD5F01] text-white shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Dán nhiều dòng (Excel / CSV)
          </button>
        </div>

        {tab === 'topics' ? (
          <div className="space-y-3.5">
            {/* CEFR Filter Row */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold text-muted-foreground mr-1">
                Trình độ:
              </span>
              {CEFR_FILTERS.map((f) => {
                const count =
                  f.key === 'ALL'
                    ? allDecks.length
                    : allDecks.filter((d) => d.cefr === f.key).length
                if (f.key !== 'ALL' && count === 0) return null
                return (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setCefrFilter(f.key)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer transition-all ${
                      cefrFilter === f.key
                        ? 'bg-foreground text-background border-foreground'
                        : 'bg-card/60 text-muted-foreground border-border/60 hover:text-foreground'
                    }`}
                  >
                    {f.label}
                  </button>
                )
              })}
            </div>

            {/* Course Selector Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {filteredDecks.map((deck) => {
                const savedCount = deck.items.filter((i) =>
                  savedSet.has(i.term.trim().toLowerCase())
                ).length
                return (
                  <button
                    key={deck.id}
                    type="button"
                    onClick={() => {
                      setActiveDeckId(deck.id)
                      setSelectedTerms({})
                    }}
                    className={`text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                      activeDeck?.id === deck.id
                        ? 'border-[#FD5F01] bg-[#FD5F01]/10'
                        : 'border-border/70 bg-card/60 hover:bg-card'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-foreground line-clamp-1">
                        {deck.title}
                      </span>
                      <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-background/80 border border-border/60 shrink-0">
                        {savedCount}/{deck.items.length}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>

            {activeDeck && (
              <>
                <p className="text-xs text-muted-foreground">{activeDeck.description}</p>
                <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                  {activeDeck.items.map((item) => {
                    const alreadySaved = savedSet.has(item.term.trim().toLowerCase())
                    const checked = !alreadySaved && (selectedTerms[item.term] ?? true)
                    return (
                      <label
                        key={item.term}
                        className={`flex items-start gap-3 p-2.5 rounded-xl border text-xs ${
                          alreadySaved
                            ? 'bg-emerald-500/5 border-emerald-500/20 opacity-75'
                            : 'bg-muted/40 border-border/50 cursor-pointer hover:bg-muted/70'
                        }`}
                      >
                        <Checkbox
                          checked={alreadySaved || checked}
                          disabled={alreadySaved}
                          onCheckedChange={(val) =>
                            setSelectedTerms((prev) => ({
                              ...prev,
                              [item.term]: val === true
                            }))
                          }
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <strong className="text-sm text-foreground">{item.term}</strong>
                            {item.phoneticReading && (
                              <span className="text-muted-foreground">{item.phoneticReading}</span>
                            )}
                            {item.ipa && (
                              <span className="text-muted-foreground">{item.ipa}</span>
                            )}
                            {alreadySaved && (
                              <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                                Đã có
                              </span>
                            )}
                          </div>
                          <p className="text-foreground/85 mt-0.5">
                            {item.meanings[0]?.meaningVi}
                          </p>
                        </div>
                      </label>
                    )
                  })}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/40">
                  <span className="text-[11px] text-muted-foreground">
                    Còn <strong className="text-foreground">{unimportedInDeck.length}</strong> từ chưa có trong kho của bạn
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={importing || unimportedInDeck.length === 0}
                      onClick={() => void handleImportItems(unimportedInDeck.slice(0, 10))}
                      className="cursor-pointer text-xs gap-1.5"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-[#FD5F01]" />
                      Nạp 10 từ mới tiếp theo
                    </Button>
                    <Button
                      type="button"
                      className="btn btn-primary cursor-pointer text-xs gap-1.5"
                      disabled={importing || unimportedInDeck.length === 0}
                      onClick={() =>
                        void handleImportItems(
                          unimportedInDeck.filter(
                            (i) => selectedTerms[i.term] ?? true
                          )
                        )
                      }
                    >
                      <Check className="w-4 h-4" />
                      {importing ? 'Đang nạp…' : `Nạp hết (${unimportedInDeck.filter((i) => selectedTerms[i.term] ?? true).length} từ)`}
                    </Button>
                  </div>
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">
              Nhập mỗi dòng một từ theo định dạng{' '}
              <code className="px-1.5 py-0.5 rounded bg-muted">
                từ vựng | nghĩa tiếng Việt | câu ví dụ (tùy chọn)
              </code>{' '}
              hoặc copy-paste 2–3 cột trực tiếp từ Excel / Google Sheets.
            </p>
            <Textarea
              rows={7}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={`resilient | kiên cường, phục hồi nhanh | She remained resilient in adversity.\nserendipity | sự tình cờ may mắn | Finding this café was pure serendipity.`}
              className="glass-control text-xs font-mono"
            />
            <div className="flex items-center justify-between pt-1">
              <span className="text-xs text-muted-foreground">
                Đã nhận diện: <strong className="text-foreground">{parsedItems.length}</strong> từ hợp lệ
              </span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                >
                  Hủy
                </Button>
                <Button
                  type="button"
                  className="btn btn-primary cursor-pointer"
                  disabled={!parsedItems.length || importing}
                  onClick={handleImportPaste}
                >
                  <Upload className="w-4 h-4 mr-1" />
                  {importing ? 'Đang import…' : `Import ${parsedItems.length} từ`}
                </Button>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
