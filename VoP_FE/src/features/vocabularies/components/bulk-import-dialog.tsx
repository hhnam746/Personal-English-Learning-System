import { useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Layers, FileText, Sparkles, Check, Upload } from 'lucide-react'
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
import { TOPIC_DECKS, type TopicDeck } from '../data/starter-decks'
import vocabularyService from '../services'
import type { VocabularyInput } from '../types'

interface BulkImportDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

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

  const decks = TOPIC_DECKS[currentLanguage] || []
  const [tab, setTab] = useState<'topics' | 'paste'>('topics')
  const [activeDeckId, setActiveDeckId] = useState<string>(decks[0]?.id || '')
  const [selectedTerms, setSelectedTerms] = useState<Record<string, boolean>>({})
  const [rawText, setRawText] = useState('')
  const [importing, setImporting] = useState(false)

  const activeDeck: TopicDeck | undefined =
    decks.find((d) => d.id === activeDeckId) || decks[0]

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

  const handleImportDeck = async () => {
    if (!activeDeck) return
    const checked = activeDeck.items.filter(
      (item) => selectedTerms[item.term] ?? true
    )
    if (!checked.length) {
      toast.info('Hãy chọn ít nhất 1 từ vựng để nạp.')
      return
    }
    setImporting(true)
    try {
      const { added, skipped } = await vocabularyService.saveMany(checked)
      await refreshAll()
      toast.success(
        `Đã thêm ${added} từ vào kho${skipped ? ` (${skipped} từ đã có sẵn được bỏ qua)` : ''}!`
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto glass-panel">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#FD5F01]" />
            Nạp nhanh kho từ vựng ({activeLang.flag} {activeLang.label})
          </DialogTitle>
          <DialogDescription>
            Chọn bộ từ theo chủ đề hoặc dán danh sách từ từ Excel / Notion để nạp hàng loạt.
          </DialogDescription>
        </DialogHeader>

        <div className="flex p-1 rounded-xl bg-muted/60 border border-border/60 mb-3">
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
            Bộ chủ đề chọn lọc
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
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {decks.map((deck) => (
                <button
                  key={deck.id}
                  type="button"
                  onClick={() => {
                    setActiveDeckId(deck.id)
                    setSelectedTerms({})
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                    activeDeck?.id === deck.id
                      ? 'border-[#FD5F01] bg-[#FD5F01]/10 text-[#FD5F01]'
                      : 'border-border/70 bg-card/60 text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {deck.title} ({deck.items.length})
                </button>
              ))}
            </div>

            {activeDeck && (
              <>
                <p className="text-xs text-muted-foreground">{activeDeck.description}</p>
                <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                  {activeDeck.items.map((item) => {
                    const checked = selectedTerms[item.term] ?? true
                    return (
                      <label
                        key={item.term}
                        className="flex items-start gap-3 p-2.5 rounded-xl bg-muted/40 border border-border/50 cursor-pointer hover:bg-muted/70"
                      >
                        <Checkbox
                          checked={checked}
                          onCheckedChange={(val) =>
                            setSelectedTerms((prev) => ({
                              ...prev,
                              [item.term]: val === true
                            }))
                          }
                        />
                        <div className="min-w-0 flex-1 text-xs">
                          <div className="flex items-center gap-2 flex-wrap">
                            <strong className="text-sm text-foreground">{item.term}</strong>
                            {item.phoneticReading && (
                              <span className="text-muted-foreground">{item.phoneticReading}</span>
                            )}
                            {item.ipa && (
                              <span className="text-muted-foreground">{item.ipa}</span>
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
                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => onOpenChange(false)}
                  >
                    Đóng
                  </Button>
                  <Button
                    type="button"
                    className="btn btn-primary cursor-pointer"
                    disabled={importing}
                    onClick={handleImportDeck}
                  >
                    <Check className="w-4 h-4 mr-1" />
                    {importing ? 'Đang nạp…' : 'Nạp chủ đề này'}
                  </Button>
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
