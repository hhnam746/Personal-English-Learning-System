import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Sparkles,
  Bell,
  Play,
  CheckCircle2,
  Clock,
  CalendarPlus,
  AlertTriangle
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import {
  buildDailyReminderIcs,
  type GoldenTimeForecast
} from '@/lib/srs-engine'

interface GoldenTimeWidgetProps {
  dueCount: number
  newCount: number
  leechCount?: number
  forecast?: GoldenTimeForecast
  reminderHour?: number
}

function formatCountdown(targetIso: string | null | undefined): string | null {
  if (!targetIso) return null
  const diffMs = Date.parse(targetIso) - Date.now()
  if (Number.isNaN(diffMs) || diffMs <= 0) return 'Sẵn sàng ngay'
  const totalMins = Math.floor(diffMs / 60_000)
  const hours = Math.floor(totalMins / 60)
  const mins = totalMins % 60
  if (hours >= 24) {
    const days = Math.floor(hours / 24)
    return `Còn ${days} ngày ${hours % 24} giờ`
  }
  if (hours > 0) return `Còn ${hours} giờ ${mins} phút`
  return `Còn ${Math.max(1, mins)} phút`
}

export function GoldenTimeWidget({
  dueCount,
  newCount,
  leechCount = 0,
  forecast,
  reminderHour = 20
}: GoldenTimeWidgetProps) {
  const [hasNotificationPermission, setHasNotificationPermission] = useState(
    () =>
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'granted'
  )
  const [tickNow, setTickNow] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => {
      setTickNow((t) => t + 1)
    }, 30_000)
    return () => clearInterval(timer)
  }, [])

  void tickNow
  const countdown = formatCountdown(forecast?.nextDueAt)

  const requestNotification = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      toast.info('Trình duyệt không hỗ trợ thông báo.')
      return
    }

    try {
      const permission = await Notification.requestPermission()
      if (permission === 'granted') {
        setHasNotificationPermission(true)
        toast.success('Đã bật thông báo! Hệ thống sẽ nhắc khi đến Thời điểm vàng.')
      } else {
        toast.info('Thông báo chưa được cấp quyền.')
      }
    } catch {
      toast.error('Không thể kích hoạt thông báo.')
    }
  }

  const downloadIcsReminder = () => {
    const appUrl =
      typeof window !== 'undefined' ? window.location.origin : 'https://personal-english-learning-system.vercel.app'
    const ics = buildDailyReminderIcs(reminderHour, appUrl)
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'vop-recall-daily-reminder.ics'
    a.click()
    URL.revokeObjectURL(url)
    toast.success(`Đã tải lịch nhắc hằng ngày lúc ${String(reminderHour).padStart(2, '0')}:00!`)
  }

  const isGoldenTime = dueCount > 0

  return (
    <div
      className={`rounded-2xl p-5 border backdrop-blur-xl transition-all shadow-lg relative overflow-hidden mb-6 ${
        isGoldenTime
          ? 'bg-gradient-to-r from-[#FD5F01]/15 via-orange-500/10 to-amber-500/10 border-[#FD5F01]/40'
          : 'bg-card/70 border-border/60'
      }`}
    >
      {isGoldenTime && (
        <div className="absolute -top-12 -right-12 w-32 h-32 bg-[#FD5F01]/20 rounded-full blur-2xl animate-pulse pointer-events-none" />
      )}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold tracking-wide uppercase ${
                isGoldenTime
                  ? 'bg-[#FD5F01] text-white shadow-sm'
                  : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {isGoldenTime ? (
                <>
                  <Sparkles className="w-3.5 h-3.5 animate-spin" />
                  Thời điểm vàng ôn tập
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Trí nhớ ổn định
                </>
              )}
            </span>

            {!hasNotificationPermission && (
              <button
                type="button"
                onClick={requestNotification}
                className="text-[11px] text-muted-foreground hover:text-foreground inline-flex items-center gap-1 transition-colors cursor-pointer"
                title="Bật nhắc nhở trình duyệt khi đến thời điểm vàng"
              >
                <Bell className="w-3 h-3 text-[#FD5F01]" />
                Bật thông báo
              </button>
            )}

            <button
              type="button"
              onClick={downloadIcsReminder}
              className="text-[11px] text-muted-foreground hover:text-foreground inline-flex items-center gap-1 transition-colors cursor-pointer"
              title="Tải lịch hẹn tự động mỗi ngày cho Apple / Google Calendar"
            >
              <CalendarPlus className="w-3 h-3 text-[#FD5F01]" />
              Thêm vào Lịch hằng ngày
            </button>
          </div>

          <h3 className="text-base font-bold text-foreground flex items-center gap-2 flex-wrap">
            {isGoldenTime ? (
              <>
                Có <span className="text-[#FD5F01] text-lg font-extrabold">{dueCount}</span> từ vựng đang ở Thời điểm vàng!
              </>
            ) : countdown ? (
              <>Đợt ôn vàng kế tiếp: <span className="text-[#FD5F01]">{countdown}</span></>
            ) : (
              'Bạn chưa có từ vựng nào bị quá hạn'
            )}
          </h3>

          <p className="text-xs text-muted-foreground leading-relaxed">
            {isGoldenTime
              ? 'Ôn lại đúng thời điểm não sắp quên giúp củng cố trí nhớ dài hạn nhanh gấp đôi với ít lượt ôn hơn.'
              : newCount > 0
                ? `Hiện có ${newCount} từ mới sẵn sàng trong kho. Bạn có thể nạp thêm vào trí nhớ ngay!`
                : 'Tất cả từ vựng đều đang ở trạng thái ghi nhớ ổn định.'}
          </p>

          {/* Forecast & Leech Pills */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {forecast && (
              <>
                <span className="px-2.5 py-1 rounded-xl text-[11px] font-medium bg-background/60 border border-border/50 text-muted-foreground inline-flex items-center gap-1">
                  <Clock className="w-3 h-3 text-[#FD5F01]" />
                  +3 giờ tới: <strong className="text-foreground">{forecast.dueIn3Hours}</strong>
                </span>
                <span className="px-2.5 py-1 rounded-xl text-[11px] font-medium bg-background/60 border border-border/50 text-muted-foreground">
                  Hôm nay: <strong className="text-foreground">{forecast.dueToday}</strong>
                </span>
                <span className="px-2.5 py-1 rounded-xl text-[11px] font-medium bg-background/60 border border-border/50 text-muted-foreground">
                  Ngày mai: <strong className="text-foreground">{forecast.dueTomorrow}</strong>
                </span>
              </>
            )}

            {leechCount > 0 && (
              <Link
                to="/library?filter=leech"
                className="px-2.5 py-1 rounded-xl text-[11px] font-semibold bg-rose-500/10 border border-rose-500/25 text-rose-600 dark:text-rose-400 inline-flex items-center gap-1 hover:bg-rose-500/20 transition-colors"
              >
                <AlertTriangle className="w-3 h-3" />
                {leechCount} từ hay quên
              </Link>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {isGoldenTime ? (
            <Link to="/practice">
              <Button className="h-10 px-5 rounded-xl bg-[#FD5F01] hover:bg-[#e05401] text-white font-semibold shadow-md flex items-center gap-2 transition-transform hover:scale-105 active:scale-95 cursor-pointer">
                <Play className="w-4 h-4 fill-white" />
                Ôn ngay thời điểm vàng
              </Button>
            </Link>
          ) : (
            <Link to="/practice">
              <Button
                variant="outline"
                className="h-10 px-4 rounded-xl border-border/80 font-medium flex items-center gap-2 hover:bg-accent/60 cursor-pointer"
              >
                <Clock className="w-4 h-4 text-[#FD5F01]" />
                {newCount > 0 ? 'Học từ mới ngay' : 'Luyện thêm tự do'}
              </Button>
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}
