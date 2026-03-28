import { Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { BmsSessionProvider } from '@/contexts/BmsSessionContext'
import { SessionValidator } from '@/components/session/SessionValidator'
import { LoadingSpinner } from '@/components/layout/LoadingSpinner'
import { AppLayout } from '@/components/layout/AppLayout'

import Overview from '@/pages/Overview'
import Trends from '@/pages/Trends'
import DepartmentAnalytics from '@/pages/DepartmentAnalytics'
import Demographics from '@/pages/Demographics'

function AppRoutes() {
  return (
    <Suspense fallback={<LoadingSpinner size="lg" message="กำลังโหลดหน้า..." className="min-h-[50vh]" />}>
      <Routes>
        <Route path="/" element={<Overview />} />
        <Route path="/trends" element={<Trends />} />
        <Route path="/departments" element={<DepartmentAnalytics />} />
        <Route path="/demographics" element={<Demographics />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}

export default function App() {
  return (
    <BrowserRouter basename="/bmsdashboard">
      <BmsSessionProvider>
        <SessionValidator>
          <AppLayout>
            <AppRoutes />
          </AppLayout>
        </SessionValidator>
      </BmsSessionProvider>
    </BrowserRouter>
  )
}
