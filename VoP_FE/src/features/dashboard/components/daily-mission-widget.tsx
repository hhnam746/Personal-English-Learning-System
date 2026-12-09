import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { Flame, Shield, Trophy, Target, Zap, Layers, Sparkles, CheckCircle2 } from 'lucide-react'
import { toast } from 'sonner'
import { computeXpRank } from '@/lib/srs-engine'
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
      className="rounded-3xl p-5 bg-card/80 backdrop-blur-xl border border-border/70 shadow-lg mb-6"
      aria-label="Nhiệm vụ học tập hôm nay"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        {/* Daily Goal Ring */}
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
                  Hoàn thành!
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

        {/* 3 Daily Action Quests */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <Link
            to="/practice"
            className="rounded-2xl p-3 bg-muted/40 hover:bg-[#FD5F01]/10 border border-border/60 hover:border-[#FD5F01]/40 transition-all flex flex-col justify-between gap-1.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase text-[#FD5F01]">
                Nhiệm vụ 1
              </span>
              <Zap className="w-3.5 h-3.5 text-[#FD5F01]" />
            </div>
            <div className="text-xs font-bold text-foreground">
              {dueCount > 0 ? `Ôn ${dueCount} từ giờ vàng` : 'Luyện tập thông minh'}
            </div>
            <span className="text-[11px] text-muted-foreground">+25 XP / phiên</span>
          </Link>

          <Link
            to="/flashcards"
            className="rounded-2xl p-3 bg-muted/40 hover:bg-amber-500/10 border border-border/60 hover:border-amber-500/40 transition-all flex flex-col justify-between gap-1.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase text-amber-600 dark:text-amber-400">
                Nhiệm vụ 2
              </span>
              <Layers className="w-3.5 h-3.5 text-amber-500" />
            </div>
            <div className="text-xs font-bold text-foreground">
              {newCount > 0 ? `Lật ${Math.min(5, newCount)} thẻ mới` : 'Lật thẻ Active Recall'}
            </div>
            <span className="text-[11px] text-muted-foreground">4 mức FSRS · +5 XP/thẻ</span>
          </Link>

          <Link
            to="/flashcards?mode=match"
            className="rounded-2xl p-3 bg-muted/40 hover:bg-emerald-500/10 border border-border/60 hover:border-emerald-500/40 transition-all flex flex-col justify-between gap-1.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase text-emerald-600 dark:text-emerald-400">
                Nhiệm vụ 3
              </span>
              <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
            </div>
            <div className="text-xs font-bold text-foreground">
              Ghép thẻ phản xạ
            </div>
            <span className="text-[11px] text-muted-foreground">Tăng tốc độ nhớ 60s</span>
          </Link>
        </div>
      </div>
    </section>
  )
}
