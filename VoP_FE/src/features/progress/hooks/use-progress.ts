import { useQuery } from '@tanstack/react-query'
import { useLanguageStore } from '@/lib/zustand/language.store'
import service from '../services'

export function useProgressDue() {
  const { currentLanguage } = useLanguageStore()
  return useQuery({
    queryKey: ['vocabularies', 'progress-due', currentLanguage],
    queryFn: ({ signal }) => service.due(signal),
    refetchInterval: 30_000
  })
}

export function useProgressSessions(page: number) {
  const { currentLanguage } = useLanguageStore()
  return useQuery({
    queryKey: ['practice', 'history', currentLanguage, page],
    refetchOnMount: 'always',
    queryFn: ({ signal }) => service.sessions(page, signal)
  })
}
