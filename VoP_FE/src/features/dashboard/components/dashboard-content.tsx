import { Progress } from '@/components/ui/progress'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { Link } from 'react-router-dom'
import { ChartNoAxesColumn, Target, BookOpen, Layers } from 'lucide-react'
import { SummaryBlob } from '@/components/organic-summary'
import { AccuracyBlob } from '@/components/organic-accuracy'
import { BrainBlob } from '@/components/organic-brain'
import { useWordDialog } from '@/features/vocabularies/hooks/use-word-dialog'
import type { Dashboard } from '../types'
import { ActivityChart } from './activity-chart'
import { DailyMissionWidget } from './daily-mission-widget'
import { GoldenTimeWidget } from './golden-time-widget'
import { MochiMemoryTiers } from './mochi-memory-tiers'
import { OnboardingHero } from './onboarding-hero'
import { StudyHeatmap } from './study-heatmap'

export function DashboardContent({
  data,
  days,
  onDays,
  dueWords,
  dueError,
  onDueRetry
}: {
  data: Dashboard
  days: number
  onDays: (days: number) => void
  dueWords: { vocabularyId: string; meaningId: string; meaningVi: string; term: string }[]
  dueError: boolean
  onDueRetry: () => void
}) {
  const dialog = useWordDialog()

  return (
    <div className="dashboard-composition">
      {/* Tier 0: 30s Interactive Onboarding if library is empty */}
      {data.totalWords === 0 && <OnboardingHero />}

      {/* Tier 1: Daily Mission + Hourly Golden Time */}
      <DailyMissionWidget
        profile={data.dailyProfile}
        dueCount={data.dueMeanings}
        newCount={data.newMeanings}
      />

      <GoldenTimeWidget
        dueCount={data.dueMeanings}
        newCount={data.newMeanings}
        leechCount={data.leechCount}
        forecast={data.forecast}
        reminderHour={data.dailyProfile?.reminderHour}
      />

      {/* Upcoming quick due chips (compact bar only when due words exist) */}
      {(dueWords.length > 0 || dueError) && (
        <section className="rounded-2xl p-4 bg-card/70 backdrop-blur-xl border border-border/60 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-foreground flex items-center gap-1.5 mr-1">
              <Layers className="w-4 h-4 text-[#FD5F01]" />
              Sắp quên:
            </span>
            {dueError ? (
              <button className="text-link text-xs" onClick={onDueRetry}>
                Chưa tải được từ đến hạn. Thử lại
              </button>
            ) : (
              dueWords.map((w) => (
                <button
                  key={w.meaningId}
                  type="button"
                  onClick={() => dialog.openDetail(w.vocabularyId)}
                  className="px-2.5 py-1 rounded-xl text-xs font-medium bg-[#FD5F01]/10 hover:bg-[#FD5F01]/20 text-foreground border border-[#FD5F01]/25 transition-colors cursor-pointer"
                >
                  <strong>{w.term}</strong> · {w.meaningVi}
                </button>
              ))
            )}
          </div>
          <Link className="text-xs font-semibold text-[#FD5F01] hover:underline" to="/library?filter=due">
            Xem tất cả ({data.dueMeanings}) →
          </Link>
        </section>
      )}

      {/* Tier 2: Memory Health (Unified 5-Tier Mochi SRS + 28-Day Heatmap) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <MochiMemoryTiers levels={data.levels} totalLearned={data.learnedMeanings} />
        </div>
        <div className="lg:col-span-5 grid grid-cols-1 gap-6">
          <StudyHeatmap
            activity={data.activity}
            longestStreak={data.dailyProfile?.longestStreak ?? 0}
          />
          <SummaryBlob className="vocabulary-summary !mt-0">
            <h2>Tổng số từ vựng</h2>
            <div className="vocab-total">
              <strong>{data.totalWords}</strong>
              <span className="muted">{data.totalMeanings} nghĩa</span>
            </div>
            <Progress
              className="meter"
              aria-label="Tỷ lệ nghĩa đã bắt đầu học"
              value={data.learnedMeanings}
              max={Math.max(data.totalMeanings, 1)}
            />
            <div className="vocab-breakdown">
              <span>
                <BookOpen className="icon" /> Đã học{' '}
                <strong>{data.learnedMeanings}</strong> nghĩa
              </span>
              <Link className="text-link" to="/library?filter=0">
                Chưa học <strong>{data.newMeanings}</strong> nghĩa
              </Link>
            </div>
          </SummaryBlob>
        </div>
      </div>

      {/* Tier 3: Activity Trend & Accuracy */}
      <div className="dashboard-bottom">
        <section className="surface dashboard-activity">
          <div className="panel-top">
            <h2>
              <ChartNoAxesColumn className="icon" /> Hoạt động học tập
            </h2>
            <Select
              value={String(days)}
              onValueChange={(value) => onDays(Number(value))}
            >
              <SelectTrigger
                className="glass-control"
                aria-label="Khoảng thời gian hoạt động"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper" align="end">
                <SelectGroup>
                  <SelectItem value="7">7 ngày gần đây</SelectItem>
                  <SelectItem value="14">14 ngày gần đây</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
          <ActivityChart days={data.activity} />
          <p className="chart-note">Lượt đánh giá · Lịch địa phương</p>
        </section>
        <AccuracyBlob className="accuracy-panel accuracy-panel--with-brain">
          <h2>
            <Target className="icon" /> Tỷ lệ trả lời đúng
          </h2>
          <strong className="accuracy-total">
            {data.accuracyPercent === null
              ? '—'
              : Math.round(data.accuracyPercent)}
            {data.accuracyPercent !== null && <span>%</span>}
          </strong>
          <p>
            {data.correctAssessments} / {data.assessmentAnswers} lượt đánh giá
          </p>
          <Progress
            className="meter"
            aria-label="Tỷ lệ trả lời đúng"
            value={data.accuracyPercent ?? 0}
          />
          <BrainBlob />
        </AccuracyBlob>
      </div>
    </div>
  )
}
