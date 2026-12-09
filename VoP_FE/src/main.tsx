import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { LoadingState } from '@/components/query-state'
import AppLayout from '@/layouts/app.layout'
import { publicRoutes } from '@/routes/public.route'
import { flushOfflineQueue } from '@/lib/supabase-helpers'
import './index.css'

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    void flushOfflineQueue()
  })
  if (navigator.onLine) {
    void flushOfflineQueue()
  }
  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    window.addEventListener('load', () => {
      void navigator.serviceWorker.register('/sw.js').catch(() => {})
    })
  }
}

const router = createBrowserRouter([
  {
    element: <AppLayout />,
    hydrateFallbackElement: <LoadingState />,
    children: publicRoutes
  }
])
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>
)
