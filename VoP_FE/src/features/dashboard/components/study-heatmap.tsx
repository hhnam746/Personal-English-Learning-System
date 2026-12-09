import { CalendarCheck } from 'lucide-react'
import type { DailyActivity } from '../types'

interface StudyHeatmapProps {
  activity: DailyActivity[]
  longestStreak?: number
}

function toYmd(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function StudyHeatmap({ activity, longestStreak = 0 }: StudyHeatmapProps) {
  const byDate = new Map(activity.map((a) => [a.date, a]))
  const cells = Array.from({ length: 28 }, (_, idx) => {
    const d = new Date()
    d.setDate(d.getDate() - (27 - idx))
    const key = toYmd(d)
    const log = byDate.get(key)
    const score =
      (log?.assessmentAnswers ?? 0) +
      (log?.flashcardReviews ?? 0) +
      (log?.completedSessions ?? 0) * 3
    return { date: key, score, xp: log?.xpEarned ?? 0 }
  })

  const activeDaysCount = cells.filter((c) => c.score > 0).length

  const cellColor = (score: number) => {
    if (score === 0) return 'bg-muted/50 border-border/40'
    if (score < 5) return 'bg-[#FD5F01]/30 border-[#FD5F01]/40'
    if (score < 12) return 'bg-[#FD5F01]/65 border-[#FD5F01]/70'
    return 'bg-[#FD5F01] border-[#FD5F01] shadow-sm'
  }

  return (
    <section className="rounded-2xl p-5 bg-card/75 backdrop-blur-xl border border-border/60 shadow-md flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <CalendarCheck className="w-5 h-5 text-[#FD5F01]" />
            <h3 className="text-base font-bold text-foreground">
              Nhịp học 28 ngày
            </h3>
          </div>
          <span className="text-xs text-muted-foreground">
            Kỷ lục: <strong className="text-foreground">{longestStreak} ngày</strong>
          </span>
        </div>

        <div className="grid grid-cols-7 gap-2 my-3" role="grid" aria-label="Bản đồ nhiệt 28 ngày">
          {cells.map((cell) => (
            <div
              key={cell.date}
              title={`${cell.date}: ${cell.score > 0 ? `${cell.score} hoạt động · +${cell.xp} XP` : 'Chưa học'}`}
              className={`aspect-square rounded-lg border transition-transform hover:scale-110 flex items-center justify-center text-[10px] font-bold ${cellColor(cell.score)} ${
                cell.score >= 12 ? 'text-white' : 'text-muted-foreground'
              }`}
            >
              {cell.date.slice(8)}
            </div>
          ))}
        </div>
      </div>

      <div className="pt-3 border-t border-border/40 flex items-center justify-between text-[11px] text-muted-foreground">
        <span>
          Đã học <strong className="text-foreground">{activeDaysCount}/28</strong> ngày gần nhất
        </span>
        <div className="flex items-center gap-1">
          <span>Ít</span>
          <span className="w-3 h-3 rounded bg-muted/50 border border-border/40" />
          <span className="w-3 h-3 rounded bg-[#FD5F01]/30" />
          <span className="w-3 h-3 rounded bg-[#FD5F01]/65" />
          <span className="w-3 h-3 rounded bg-[#FD5F01]" />
          <span>Nhiều</span>
        </div>
      </div>
    </section>
  )
}
