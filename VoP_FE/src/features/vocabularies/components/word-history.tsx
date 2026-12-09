import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { getCurrentUserId } from '@/lib/supabase-helpers'
import { Button } from '@/components/ui/button'

interface HistoryRow {
  id: string
  type: 'flashcard' | 'practice'
  label: string
  detail: string
  at: string
}

const formatDate = (value: string) => new Date(value).toLocaleString('vi-VN')

export function WordHistory({ id }: { id: string }) {
  const [open, setOpen] = useState(false)
  const [page, setPage] = useState(1)
  const pageSize = 8

  const history = useQuery({
    queryKey: ['vocabularies', id, 'history', page],
    enabled: open && !!id,
    queryFn: async () => {
      const userId = await getCurrentUserId()
      const [{ data: prog }, { data: reviews }, { data: sessionWords }] =
        await Promise.all([
          supabase
            .from('learning_progress')
            .select('level, next_review_at, reps, lapses, ease_factor')
            .eq('vocabulary_id', id)
            .maybeSingle(),
          supabase
            .from('flashcard_reviews')
            .select('id, rating, reviewed_at')
            .eq('user_id', userId)
            .eq('vocabulary_id', id)
            .order('reviewed_at', { ascending: false })
            .limit(20),
          supabase
            .from('session_words')
            .select(
              `
              id, level_at_start,
              exercise_attempts ( id, exercise_type, is_correct, answered_at )
            `
            )
            .eq('vocabulary_id', id)
            .limit(20)
        ])

      const rows: HistoryRow[] = []

      for (const r of reviews || []) {
        rows.push({
          id: `fc-${r.id}`,
          type: 'flashcard',
          label: 'Flashcard',
          detail: r.rating === 'remembered' ? 'Đã nhớ' : 'Chưa nhớ',
          at: r.reviewed_at
        })
      }

      for (const sw of sessionWords || []) {
        const attempts = (
          sw.exercise_attempts as unknown as {
            id: string
            exercise_type: string
            is_correct: boolean
            answered_at: string
          }[]
        ) || []
        for (const a of attempts) {
          rows.push({
            id: `ex-${a.id}`,
            type: 'practice',
            label: `Luyện tập (${a.exercise_type})`,
            detail: a.is_correct ? 'Chính xác' : 'Chưa đúng',
            at: a.answered_at
          })
        }
      }

      rows.sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
      const start = (page - 1) * pageSize
      return {
        progress: prog,
        items: rows.slice(start, start + pageSize),
        totalItems: rows.length
      }
    }
  })

  const prog = history.data?.progress

  return (
    <details onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>Lịch sử ôn tập</summary>
      {open && (
        <>
          {prog && (
            <p className="muted">
              Level {prog.level} · {prog.reps ?? 0} lượt ôn · Quên {prog.lapses ?? 0} lần
              {prog.next_review_at && ` · Ôn kế tiếp: ${formatDate(prog.next_review_at)}`}
            </p>
          )}
          {history.isPending && <p role="status">Đang tải lịch sử…</p>}
          {history.isError && (
            <p role="alert">Không tải được toàn bộ lịch sử.</p>
          )}
          {history.data?.items.length === 0 && <p>Chưa có lượt ôn.</p>}
          {history.data?.items.map((item) => (
            <p key={item.id}>
              {item.label} · {item.detail} · {formatDate(item.at)}
            </p>
          ))}
          {history.data && history.data.totalItems > pageSize && (
            <div className="form-actions">
              <Button
                type="button"
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
              >
                Trang trước
              </Button>
              <Button
                type="button"
                disabled={page * pageSize >= history.data.totalItems}
                onClick={() => setPage(page + 1)}
              >
                Trang sau
              </Button>
            </div>
          )}
        </>
      )}
    </details>
  )
}
