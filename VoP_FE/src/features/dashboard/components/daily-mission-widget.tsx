import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import {
  Flame,
  Shield,
  Trophy,
  Target,
  Zap,
  Layers,
  Headphones,
  BookMarked,
  CheckCircle2,
  Timer
} from 'lucide-react'
import { toast } from 'sonner'
import { computeXpRank } from '@/lib/srs-engine'
import { playTap } from '@/lib/sound-fx'
import dailyProfileService, { type DailyProfileSummary } from '../daily-profile.service'

interface DailyMissionWidgetProps {
  profile?: DailyProfileSummary
  dueCount: number
  newCount: number
}

const GOAL_OPTIONS = [5, 10, 20, 30] as const

export function DailyMissionWidget({
  profile,
  dueCount,
  newCount
}: DailyMissionWidgetProps) {
  const client = useQueryClient()
  const [updatingGoal, setUpdatingGoal] = useState(false)

  const dailyGoal = profile?.dailyGoalWords ?? 10
  const todayWords = profile?.todayWords ?? 0
  const xpTotal = profile?.xpTotal ?? 0
  const currentStreak = profile?.currentStreak ?? 0
  const freezes = profile?.streakFreezes ?? 1
  const rank = computeXpRank(xpTotal)

  const goalPct = Math.min(100, Math.round((todayWords / Math.max(1, dailyGoal)) * 100))
  const goalDone = todayWords >= dailyGoal
  const circumference = 2 * Math.PI * 30
  const strokeOffset = circumference - (goalPct / 100) * circumference

  const handleGoalChange = async (goal: number) => {
    playTap()
    setUpdatingGoal(true)
    try {
      await dailyProfileService.updateDailyGoal(goal)
      await client.invalidateQueries({ queryKey: ['dashboard'] })
      toast.success(`Đã đặt mục tiêu ${goal} từ/ngày!`)
    } finally {
      setUpdatingGoal(false)
    }
  }

  return (
    <section
      className="rounded-3xl p-5 bg-card/85 backdrop-blur-xl border border-border/70 shadow-lg mb-5"
      aria-label="Nhiệm vụ học tập hôm nay"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        {/* Daily Goal Ring + Streak + Rank */}
        <div className="lg:col-span-5 flex items-center gap-4">
          <div className="relative w-20 h-20 shrink-0">
            <svg className="w-20 h-20 -rotate-90" viewBox="0 0 72 72">
              <circle
                cx="36"
                cy="36"
                r="30"
                fill="none"
                stroke="currentColor"
                className="text-muted/40"
                strokeWidth="7"
              />
              <circle
                cx="36"
                cy="36"
                r="30"
                fill="none"
                stroke={goalDone ? '#10b981' : '#FD5F01'}
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
                className="transition-all duration-500"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-base font-black leading-none text-foreground">
                {todayWords}/{dailyGoal}
              </span>
              <span className="text-[10px] text-muted-foreground font-semibold mt-0.5">
                từ hôm nay
              </span>
            </div>
          </div>

          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#FD5F01]/15 text-[#FD5F01]">
                <Target className="w-3 h-3" />
                Mục tiêu ngày
              </span>
              {goalDone && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="w-3 h-3" />
                  Đạt chỉ tiêu!
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {GOAL_OPTIONS.map((g) => (
                <button
                  key={g}
                  type="button"
                  disabled={updatingGoal}
                  onClick={() => void handleGoalChange(g)}
                  className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer ${
                    dailyGoal === g
                      ? 'bg-[#FD5F01] text-white border-[#FD5F01]'
                      : 'bg-muted/50 text-muted-foreground border-border/60 hover:text-foreground'
                  }`}
                >
                  {g} từ
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 text-xs text-muted-foreground pt-0.5 flex-wrap">
              <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                <Flame className="w-3.5 h-3.5 text-[#FD5F01] fill-[#FD5F01]" />
                {currentStreak} ngày
              </span>
              <span
                className="inline-flex items-center gap-1 font-semibold text-sky-600 dark:text-sky-400"
                title="Lá chắn tự bảo vệ chuỗi nếu bạn lỡ bận 1 ngày"
              >
                <Shield className="w-3.5 h-3.5" />
                {freezes} khiên
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                <Trophy className="w-3.5 h-3.5" />
                {xpTotal} XP · {rank.title}
              </span>
            </div>
          </div>
        </div>

        {/* 4 Distinct Study Launchers */}
        <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <Link
            to="/practice?mode=quick"
            className="rounded-2xl p-3 bg-gradient-to-br from-[#FD5F01]/15 to-amber-500/10 hover:from-[#FD5F01]/25 border border-[#FD5F01]/35 transition-all flex flex-col justify-between gap-1.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase text-[#FD5F01]">
                Nhanh 2 phút
              </span>
              <Timer className="w-3.5 h-3.5 text-[#FD5F01]" />
            </div>
            <div className="text-xs font-bold text-foreground">
              {dueCount > 0 ? `Ôn nhanh ${Math.min(5, dueCount)} từ` : '5 từ thông minh'}
            </div>
            <span className="text-[10px] text-muted-foreground">Giữ chuỗi cực nhanh</span>
          </Link>

          <Link
            to="/flashcards"
            className="rounded-2xl p-3 bg-muted/40 hover:bg-amber-500/10 border border-border/60 hover:border-amber-500/40 transition-all flex flex-col justify-between gap-1.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase text-amber-600 dark:text-amber-400">
                Flashcard
              </span>
              <Layers className="w-3.5 h-3.5 text-amber-500" />
            </div>
            <div className="text-xs font-bold text-foreground">
              {newCount > 0 ? `Lật ${Math.min(5, newCount)} thẻ mới` : 'Vuốt thẻ FSRS'}
            </div>
            <span className="text-[10px] text-muted-foreground">Vuốt trái/phải mượt</span>
          </Link>

          <Link
            to="/podcast"
            className="rounded-2xl p-3 bg-muted/40 hover:bg-sky-500/10 border border-border/60 hover:border-sky-500/40 transition-all flex flex-col justify-between gap-1.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase text-sky-600 dark:text-sky-400">
                Rảnh tay
              </span>
              <Headphones className="w-3.5 h-3.5 text-sky-500" />
            </div>
            <div className="text-xs font-bold text-foreground">
              Podcast Ôn Từ
            </div>
            <span className="text-[10px] text-muted-foreground">Nghe ôn mọi lúc</span>
          </Link>

          <Link
            to="/reader"
            className="rounded-2xl p-3 bg-muted/40 hover:bg-emerald-500/10 border border-border/60 hover:border-emerald-500/40 transition-all flex flex-col justify-between gap-1.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400">
                Ngữ cảnh i+1
              </span>
              <BookMarked className="w-3.5 h-3.5 text-emerald-500" />
            </div>
            <div className="text-xs font-bold text-foreground">
              Đọc hiểu & Lưu từ
            </div>
            <span className="text-[10px] text-muted-foreground">Chạm từ lưu câu mẫu</span>
          </Link>
        </div>
      </div>

      {/* Quick link to full Practice when user wants deep 12-word drill */}
      <div className="mt-3 pt-2.5 border-t border-border/40 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <span>
          Mẹo nhớ sâu: Học 1 lượt <strong>Đọc hiểu</strong> + 1 lượt <strong>Phiên nhanh 2 phút</strong> mỗi ngày giúp tăng gấp đôi khả năng phản xạ thật.
        </span>
        <Link
          to="/practice"
          className="inline-flex items-center gap-1 font-bold text-[#FD5F01] hover:underline"
        >
          <Zap className="w-3 h-3" />
          Mở phiên luyện tập đầy đủ →
        </Link>
      </div>
    </section>
  )
}
