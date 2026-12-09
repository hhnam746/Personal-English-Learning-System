import { useState, useRef, useEffect } from 'react'
import { ChevronDown, Globe, Volume2, Sparkles } from 'lucide-react'
import {
  useLanguageStore,
  SUPPORTED_LANGUAGES,
  type TargetLanguage
} from '@/lib/zustand/language.store'
import { useTtsStore } from '@/lib/zustand/tts.store'

export function LanguageSelector() {
  const { currentLanguage, setLanguage } = useLanguageStore()
  const {
    enAccent,
    esAccent,
    gender,
    useNeuralTts,
    setEnAccent,
    setEsAccent,
    setGender,
    setUseNeuralTts
  } = useTtsStore()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  const active =
    SUPPORTED_LANGUAGES.find((l) => l.code === currentLanguage) ||
    SUPPORTED_LANGUAGES[0]

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-border/50 bg-background/50 hover:bg-accent/60 transition-colors text-xs font-medium cursor-pointer"
        aria-label="Chọn ngôn ngữ học và giọng phát âm"
      >
        <span className="text-base">{active.flag}</span>
        <span className="hidden md:inline">{active.label}</span>
        {currentLanguage === 'en' && (
          <span className="hidden xl:inline text-[10px] font-bold text-[#FD5F01]">
            {enAccent === 'en-GB' ? 'UK' : 'US'}
          </span>
        )}
        <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
      </button>

      {open && (
        <div className="absolute right-0 sm:left-0 mt-2 w-64 rounded-2xl bg-card/95 backdrop-blur-xl border border-border/80 shadow-2xl p-2 z-50 animate-in fade-in zoom-in-95 duration-150 space-y-2">
          <div>
            <div className="px-2 py-1 text-[10px] uppercase tracking-wider font-semibold text-muted-foreground flex items-center gap-1.5 border-b border-border/40 mb-1">
              <Globe className="w-3 h-3 text-[#FD5F01]" />
              Ngôn ngữ học tập
            </div>

            <div className="space-y-0.5">
              {SUPPORTED_LANGUAGES.map((lang) => {
                const isSelected = lang.code === currentLanguage
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => {
                      setLanguage(lang.code as TargetLanguage)
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs transition-colors cursor-pointer text-left ${
                      isSelected
                        ? 'bg-[#FD5F01]/10 text-[#FD5F01] font-semibold'
                        : 'hover:bg-accent/60 text-foreground'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-base">{lang.flag}</span>
                      <div>
                        <p>{lang.label}</p>
                        <p className="text-[10px] text-muted-foreground font-normal">
                          {lang.sublabel}
                        </p>
                      </div>
                    </div>
                    {isSelected && (
                      <div className="w-1.5 h-1.5 rounded-full bg-[#FD5F01]" />
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Studio Voice & Accent Controls */}
          <div className="pt-2 border-t border-border/40 px-1.5 space-y-2">
            <div className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground flex items-center justify-between">
              <span className="inline-flex items-center gap-1">
                <Volume2 className="w-3 h-3 text-[#FD5F01]" />
                Giọng đọc bản xứ
              </span>
              <button
                type="button"
                onClick={() => setUseNeuralTts(!useNeuralTts)}
                className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                  useNeuralTts
                    ? 'bg-[#FD5F01]/15 text-[#FD5F01]'
                    : 'bg-muted text-muted-foreground'
                }`}
                title="Ưu tiên giọng Neural HD chuẩn phòng thu"
              >
                <Sparkles className="w-2.5 h-2.5" />
                {useNeuralTts ? 'Neural HD' : 'Thiết bị'}
              </button>
            </div>

            <div className="flex items-center gap-1 text-[11px]">
              <button
                type="button"
                onClick={() => setGender('female')}
                className={`flex-1 py-1 rounded-lg border font-semibold cursor-pointer ${
                  gender === 'female'
                    ? 'bg-[#FD5F01] text-white border-[#FD5F01]'
                    : 'bg-muted/40 text-muted-foreground border-border/50'
                }`}
              >
                Giọng Nữ
              </button>
              <button
                type="button"
                onClick={() => setGender('male')}
                className={`flex-1 py-1 rounded-lg border font-semibold cursor-pointer ${
                  gender === 'male'
                    ? 'bg-[#FD5F01] text-white border-[#FD5F01]'
                    : 'bg-muted/40 text-muted-foreground border-border/50'
                }`}
              >
                Giọng Nam
              </button>
            </div>

            {currentLanguage === 'en' && (
              <div className="flex items-center gap-1 text-[11px]">
                <button
                  type="button"
                  onClick={() => setEnAccent('en-US')}
                  className={`flex-1 py-1 rounded-lg border font-semibold cursor-pointer ${
                    enAccent === 'en-US'
                      ? 'bg-foreground text-background border-foreground'
                      : 'bg-muted/40 text-muted-foreground border-border/50'
                  }`}
                >
                  🇺🇸 Anh - Mỹ
                </button>
                <button
                  type="button"
                  onClick={() => setEnAccent('en-GB')}
                  className={`flex-1 py-1 rounded-lg border font-semibold cursor-pointer ${
                    enAccent === 'en-GB'
                      ? 'bg-foreground text-background border-foreground'
                      : 'bg-muted/40 text-muted-foreground border-border/50'
                  }`}
                >
                  🇬🇧 Anh - Anh
                </button>
              </div>
            )}

            {currentLanguage === 'es' && (
              <div className="flex items-center gap-1 text-[11px]">
                <button
                  type="button"
                  onClick={() => setEsAccent('es-ES')}
                  className={`flex-1 py-1 rounded-lg border font-semibold cursor-pointer ${
                    esAccent === 'es-ES'
                      ? 'bg-foreground text-background border-foreground'
                      : 'bg-muted/40 text-muted-foreground border-border/50'
                  }`}
                >
                  🇪🇸 Tây Ban Nha
                </button>
                <button
                  type="button"
                  onClick={() => setEsAccent('es-MX')}
                  className={`flex-1 py-1 rounded-lg border font-semibold cursor-pointer ${
                    esAccent === 'es-MX'
                      ? 'bg-foreground text-background border-foreground'
                      : 'bg-muted/40 text-muted-foreground border-border/50'
                  }`}
                >
                  🇲🇽 Mỹ Latin
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
