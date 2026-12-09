import { Volume2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { playTTS } from '@/shared/audio-tts'

export function SpeakButton({
  term,
  audioUrl,
  text,
  language = 'en',
  rate
}: {
  term: string
  audioUrl?: string | null
  text?: string
  language?: string
  rate?: number
}) {
  const speak = async () => {
    if (audioUrl && (!rate || rate >= 0.95)) {
      try {
        await new Audio(audioUrl).play()
        return
      } catch {
        // Fall back to Web Speech API TTS
      }
    }

    try {
      await playTTS(term, language, rate)
    } catch {
      toast.error('Thiết bị chưa hỗ trợ phát âm ngôn ngữ này.')
    }
  }

  return (
    <Button
      variant="ghost"
      className={text ? 'text-link' : 'icon-button'}
      type="button"
      aria-label={`Phát âm ${term}`}
      onClick={speak}
    >
      <Volume2 className="icon" aria-hidden="true" />
      {text}
    </Button>
  )
}
