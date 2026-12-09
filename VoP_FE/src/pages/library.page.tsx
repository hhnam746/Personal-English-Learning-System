import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { motion } from 'motion/react'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { Search, Pencil, Trash2, Sparkles, Upload, AlertTriangle } from 'lucide-react'
import { toast } from 'sonner'
import { queryKeys } from '@/lib/query-keys'
import { Input } from '@/components/ui/input'
import { useDashboard } from '@/features/dashboard/hooks/use-dashboard'
import { Button } from '@/components/ui/button'
import { SpeakButton } from '@/components/speak-button'
import { LoadingState, ErrorState } from '@/components/query-state'
import { useVocabularies } from '@/features/vocabularies/hooks/use-vocabularies'
import { useWordDialog } from '@/features/vocabularies/hooks/use-word-dialog'
import { useLanguageStore, SUPPORTED_LANGUAGES } from '@/lib/zustand/language.store'
import { STARTER_DECKS } from '@/features/vocabularies/data/starter-decks'
import { BulkImportDialog } from '@/features/vocabularies/components/bulk-import-dialog'
import vocabularyService from '@/features/vocabularies/services'
export default function LibraryPage() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(id)
  }, [])
  const [params, setParams] = useSearchParams()
  const dialog = useWordDialog()
  const filter = params.get('filter') || ''
  const search = params.get('search') || ''
  const sort = params.get('sort') || 'recent'
  const page = Math.min(100000, Math.max(1, Number(params.get('page')) || 1))
  const client = useQueryClient()
  const [bulkOpen, setBulkOpen] = useState(false)
  const level = /^[0-5]$/.test(filter) ? Number(filter) : undefined
  const dashboard = useDashboard(7)
  const { currentLanguage } = useLanguageStore()
  const query = useVocabularies({
    search,
    level,
    language: currentLanguage,
    dueOnly: filter === 'due',
    leechOnly: filter === 'leech',
    sort: ['recent', 'alpha', 'level'].includes(sort) ? sort : 'recent',
    page,
    pageSize: 20
  })
  const total =
    dashboard.data?.totalWords ??
    (!filter && !search && !query.isPlaceholderData
      ? query.data?.totalItems
      : undefined)
  const [loadingStarters, setLoadingStarters] = useState(false)
  const activeLang = SUPPORTED_LANGUAGES.find((l) => l.code === currentLanguage) || SUPPORTED_LANGUAGES[0]

  const handleLoadStarterDeck = async () => {
    const deck = STARTER_DECKS[currentLanguage]
    if (!deck || deck.length === 0) return
    setLoadingStarters(true)
    try {
      const { added } = await vocabularyService.saveMany(deck)
      toast.success(`Đã nạp ${added} từ vựng mẫu ${activeLang.label} thành công!`)
      await Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.vocabularies }),
        client.invalidateQueries({ queryKey: ['dashboard'] })
      ])
    } catch {
      toast.error('Không thể nạp bộ từ mẫu.')
    } finally {
      setLoadingStarters(false)
    }
  }

  const set = (name: string, value: string) => {
    const next = new URLSearchParams(params)
    next.delete('page')
    if (value) next.set(name, value)
    else next.delete(name)
    setParams(next, { replace: name === 'search' })
  }
  useEffect(() => {
    if (
      query.data &&
      !query.isPlaceholderData &&
      page > Math.max(1, Math.ceil(query.data.totalItems / 20))
    ) {
      const next = new URLSearchParams(params)
      next.set(
        'page',
        String(Math.max(1, Math.ceil(query.data.totalItems / 20)))
      )
      setParams(next, { replace: true })
    }
  }, [query.data, query.isPlaceholderData, page, params, setParams])
  return (
    <>
      <div className="page-heading flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1>Kho từ vựng</h1>
          <p>Thêm, tra từ thông minh, nạp bộ chủ đề và ôn tập theo Thời điểm vàng.</p>
        </div>
        <Button
          type="button"
          variant="outline"
          className="glass-control gap-2 cursor-pointer"
          onClick={() => setBulkOpen(true)}
        >
          <Upload className="w-4 h-4 text-[#FD5F01]" />
          Nạp bộ từ / Import nhanh
        </Button>
      </div>
      <BulkImportDialog open={bulkOpen} onOpenChange={setBulkOpen} />
      <div className="library-tools">
        <label className="search-input glass-control">
          <Search className="icon" />
          <Input
            id="word-search"
            autoComplete="off"
            aria-label="Tìm từ hoặc nghĩa tiếng Việt"
            type="search"
            value={search}
            onChange={(e) => set('search', e.target.value)}
            placeholder="Tìm từ hoặc nghĩa tiếng Việt…"
          />
        </label>
        <Select value={sort} onValueChange={(value) => set('sort', value)}>
          <SelectTrigger className="glass-control" aria-label="Sắp xếp từ">
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper" align="end">
            <SelectGroup>
              <SelectItem value="recent">Mới thêm gần đây</SelectItem>
              <SelectItem value="alpha">Từ A đến Z</SelectItem>
              <SelectItem value="level">Cấp độ tăng dần</SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>
      <div className="library-filter-row">
        <ToggleGroup
          type="single"
          value={filter || 'all'}
          onValueChange={(value) => {
            if (value) set('filter', value === 'all' ? '' : value)
          }}
          className="filter-tabs glass-segmented"
          aria-label="Lọc theo cấp độ"
        >
          {[
            ['', 'Tất cả'],
            ['due', 'Đến hạn'],
            ['leech', 'Hay quên'],
            ['0', 'Chưa học'],
            ...[1, 2, 3, 4, 5].map((l) => [String(l), `Level ${l}`])
          ].map(([value, label]) => (
            <ToggleGroupItem
              value={value || 'all'}
              key={value}
              className={filter === value ? 'selected' : ''}
            >
              {label}
              {!value && total !== undefined && (
                <span aria-hidden="true">{total}</span>
              )}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <div className="heading-count">
          {total ?? '—'}
          <span>từ đã lưu</span>
        </div>
      </div>
      {query.isPending ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState error={query.error} retry={() => void query.refetch()} />
      ) : (
        <div aria-busy={query.isFetching}>
          {query.data.items.length ? (
            <div className="table-container glass-panel">
              <table className="word-table">
                <thead>
                  <tr>
                    <th>Từ vựng / Phát âm</th>
                    <th>Nghĩa tiếng Việt</th>
                    <th>Ghi nhớ</th>
                    <th>Lịch ôn</th>
                    <th>
                      <span className="sr-only">Thao tác</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {query.data.items.map((word) => (
                    <motion.tr
                      key={word.id}
                      layout="position"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.16 }}
                    >
                      <td>
                        <div className="table-word">
                          <button onClick={() => dialog.openDetail(word.id)}>
                            <strong>{word.term}</strong>
                            <span>{word.ipa || 'Chưa có IPA'}</span>
                          </button>
                          <SpeakButton
                            term={word.term}
                            audioUrl={word.audioUrl}
                            language={word.language}
                          />
                        </div>
                      </td>
                      <td className="meaning-cell">
                        {word.meanings.map((m) => m.meaningVi).join('; ')}
                      </td>
                      <td>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`level-tag level-${word.level}`}>
                            <span aria-hidden="true" />
                            {word.mixedLevels ? 'Nhiều Level' : word.level ? `Level ${word.level}` : 'Chưa học'}
                          </span>
                          {word.isLeech && (
                            <span
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-600 dark:text-rose-400"
                              title={`Đã quên ${word.lapses ?? 0} lần`}
                            >
                              <AlertTriangle className="w-3 h-3" />
                              Khó nhớ
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        <span
                          className={`due-label ${!word.isSuspended && word.level && word.nextReviewAt && Date.parse(word.nextReviewAt) <= now ? 'is-due' : ''}`}
                        >
                          {word.isSuspended
                            ? 'Tạm dừng'
                            : !word.nextReviewAt && !word.level
                              ? 'Chờ học lần đầu'
                              : word.nextReviewAt
                                ? Date.parse(word.nextReviewAt) <= now
                                  ? 'Đến hạn ôn'
                                  : new Date(word.nextReviewAt).toLocaleString(
                                      'vi-VN'
                                    )
                                : 'Chưa có lịch'}
                        </span>
                      </td>
                      <td>
                        <div className="row-actions">
                          <Button
                            variant="ghost"
                            className="icon-button"
                            aria-label={`Sửa ${word.term}`}
                            onClick={() => dialog.openEdit(word.id)}
                          >
                            <Pencil />
                          </Button>
                          <Button
                            variant="ghost"
                            className="icon-button"
                            aria-label={`Xóa ${word.term}`}
                            onClick={() => dialog.openDelete(word.id)}
                          >
                            <Trash2 />
                          </Button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state glass-panel">
              <h2>Kho từ vựng {activeLang.label} đang trống</h2>
              <p>Thử bộ lọc khác, tự thêm từ mới hoặc nạp nhanh bộ từ khởi đầu.</p>
              <div className="flex flex-wrap items-center justify-center gap-3 mt-4">
                <Button className="btn btn-primary cursor-pointer" onClick={dialog.openCreate}>
                  Thêm từ mới
                </Button>
                {STARTER_DECKS[currentLanguage]?.length > 0 && (
                  <Button
                    variant="outline"
                    className="gap-2 border-border/80 cursor-pointer"
                    onClick={handleLoadStarterDeck}
                    disabled={loadingStarters}
                  >
                    <Sparkles className="w-4 h-4 text-[#FD5F01]" />
                    {loadingStarters ? 'Đang nạp...' : `Nạp bộ từ mẫu ${activeLang.label}`}
                  </Button>
                )}
              </div>
            </div>
          )}
          <div className="list-footer">
            <span>
              {query.isFetching
                ? 'Đang cập nhật…'
                : `Hiển thị ${query.data.items.length} / ${query.data.totalItems} từ`}
            </span>
            {(page > 1 || query.data.totalItems > 20) && (
              <div className="pagination">
                <Button
                  variant="outline"
                  disabled={page === 1 || query.isPlaceholderData}
                  onClick={() =>
                    setParams((p) => {
                      const n = new URLSearchParams(p)
                      n.set('page', String(page - 1))
                      return n
                    })
                  }
                >
                  Trước
                </Button>
                <Button
                  variant="outline"
                  disabled={
                    page * 20 >= query.data.totalItems ||
                    query.isPlaceholderData
                  }
                  onClick={() =>
                    setParams((p) => {
                      const n = new URLSearchParams(p)
                      n.set('page', String(page + 1))
                      return n
                    })
                  }
                >
                  Sau
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  )
}
