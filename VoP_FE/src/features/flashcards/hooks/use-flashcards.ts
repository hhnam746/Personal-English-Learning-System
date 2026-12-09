import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { apiError } from '@/shared/api-error'
import { useLanguageStore } from '@/lib/zustand/language.store'
import service from '../services'

export function useFlashcards(page: number, level?: number) {
  const client = useQueryClient()
  const { currentLanguage } = useLanguageStore()
  const query = useQuery({
    queryKey: ['flashcards', currentLanguage, level, page],
    refetchOnMount: 'always',
    queryFn: ({ signal }) => service.list(page, level, signal)
  })
  const rate = useMutation({
    mutationKey: ['flashcard-review'],
    mutationFn: service.rate,
    onSuccess: (_data, variables) => {
      void client.invalidateQueries({ queryKey: ['dashboard'] })
      void client.invalidateQueries({ queryKey: ['vocabularies'] })
      if (variables.updateSrs !== false) {
        toast.success('Đã cập nhật lịch ôn Thời điểm vàng & +XP!')
      } else {
        toast.success('Đã ghi nhận lượt ôn tự do.')
      }
    },
    onError: (e) => toast.error(apiError(e))
  })
  return { query, rate }
}
