import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { Rocket, Sparkles, Check, ArrowRight } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { queryKeys } from '@/lib/query-keys'
import {
  SUPPORTED_LANGUAGES,
  useLanguageStore,
  type TargetLanguage
} from '@/lib/zustand/language.store'
import { TOPIC_DECKS } from '@/features/vocabularies/data/starter-decks'
import vocabularyService from '@/features/vocabularies/services'
import { playCelebration, playTap } from '@/lib/sound-fx'

export function OnboardingHero() {
  const navigate = useNavigate()
  const client = useQueryClient()
  const { currentLanguage, setLanguage } = useLanguageStore()
  const decks = TOPIC_DECKS[currentLanguage] || []
  const [selectedDeckId, setSelectedDeckId] = useState<string>(decks[0]?.id || '')
  const [importing, setImporting] = useState(false)

  const activeDeck = decks.find((d) => d.id === selectedDeckId) || decks[0]

  const handleLanguagePick = (code: TargetLanguage) => {
    playTap()
    setLanguage(code)
    const nextDecks = TOPIC_DECKS[code] || []
    setSelectedDeckId(nextDecks[0]?.id || '')
  }

  const handleQuickStart = async () => {
    if (!activeDeck) return
    setImporting(true)
    try {
      const { added } = await vocabularyService.saveMany(activeDeck.items)
      playCelebration()
      await Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.vocabularies }),
        client.invalidateQueries({ queryKey: ['dashboard'] }),
        client.invalidateQueries({ queryKey: ['flashcards'] })
      ])
      toast.success(`Đã nạp ${added} từ vựng "${activeDeck.title}"! Bắt đầu phiên học đầu tiên nhé!`)
      navigate('/practice?mode=quick')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể nạp bộ từ khởi đầu.')
    } finally {
      setImporting(false)
    }
  }

  return (
    <section className="rounded-3xl p-6 sm:p-8 bg-gradient-to-br from-[#FD5F01]/15 via-card/90 to-amber-500/10 border border-[#FD5F01]/35 shadow-xl backdrop-blur-2xl mb-6">
      <div className="max-w-3xl space-y-5">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FD5F01] text-white text-xs font-bold shadow-sm">
          <Rocket className="w-3.5 h-3.5" />
          Bắt đầu trong 30 giây
        </div>

        <div className="space-y-1.5">
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
            Chọn ngôn ngữ & bộ từ đầu tiên của bạn
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground">
            VOP Recall kết hợp trí nhớ 5 cấp độ Mochi, đọc hiểu ngữ cảnh và luyện phát âm để bạn thuộc từ tự nhiên mỗi ngày.
          </p>
        </div>

        {/* Step 1: Language pills */}
        <div className="space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            1. Bạn muốn học ngôn ngữ nào?
          </span>
          <div className="flex flex-wrap gap-2">
            {SUPPORTED_LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => handleLanguagePick(lang.code)}
                className={`px-3.5 py-2 rounded-2xl text-xs font-bold border transition-all cursor-pointer flex items-center gap-2 ${
                  currentLanguage === lang.code
                    ? 'bg-[#FD5F01] text-white border-[#FD5F01] shadow-md scale-[1.02]'
                    : 'bg-card/80 text-foreground border-border/70 hover:border-[#FD5F01]/50'
                }`}
              >
                <span>{lang.flag}</span>
                <span>{lang.label}</span>
                {currentLanguage === lang.code && <Check className="w-3.5 h-3.5" />}
              </button>
            ))}
          </div>
        </div>

        {/* Step 2: Topic deck picker */}
        {decks.length > 0 && (
          <div className="space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              2. Chọn bộ từ khởi động ({decks.length} chủ đề):
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {decks.map((deck) => (
                <button
                  key={deck.id}
                  type="button"
                  onClick={() => {
                    playTap()
                    setSelectedDeckId(deck.id)
                  }}
                  className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                    activeDeck?.id === deck.id
                      ? 'bg-card border-[#FD5F01] ring-2 ring-[#FD5F01]/20 shadow-sm'
                      : 'bg-card/60 border-border/60 hover:bg-card'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-xs font-bold text-foreground">
                      {deck.title}
                    </strong>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FD5F01]/15 text-[#FD5F01]">
                      {deck.items.length} từ
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1 line-clamp-2">
                    {deck.description}
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="pt-1 flex flex-wrap items-center gap-3">
          <Button
            type="button"
            onClick={() => void handleQuickStart()}
            disabled={importing || !activeDeck}
            className="h-11 px-6 rounded-2xl bg-[#FD5F01] hover:bg-[#e05401] text-white font-bold shadow-lg flex items-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            {importing ? 'Đang nạp bộ từ…' : 'Nạp bộ từ & Bắt đầu học ngay'}
            <ArrowRight className="w-4 h-4" />
          </Button>
          <span className="text-xs text-muted-foreground">
            Phiên khởi động chỉ mất ~2 phút để kích hoạt Thời điểm vàng đầu tiên!
          </span>
        </div>
      </div>
    </section>
  )
}
