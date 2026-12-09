import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/query-keys'
import { useLanguageStore } from '@/lib/zustand/language.store'
import dashboardService from '../services'

export function useDashboard(days: number) {
  const { currentLanguage } = useLanguageStore()
  return useQuery({
    queryKey: [...queryKeys.dashboard(days), currentLanguage],
    queryFn: ({ signal }) => dashboardService.get(days, signal),
    refetchInterval: 60_000
  })
}

export function useDuePreview() {
  const { currentLanguage } = useLanguageStore()
  return useQuery({
    queryKey: ['vocabularies', 'due-preview', currentLanguage],
    queryFn: ({ signal }) => dashboardService.due(signal),
    refetchInterval: 60_000
  })
}
