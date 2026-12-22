import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './auth/AuthContext'
import AppShell from './components/layout/AppShell'
import { LoadingState, NotFoundState } from './components/states/StatusScreens'
import { ToastProvider } from './components/ui/Toast'
import LoginPage from './pages/LoginPage'
import TwoFactorPage from './pages/TwoFactorPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'

const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const FamiliesPage = lazy(() => import('./pages/FamiliesPage'))
const FamilyDetailPage = lazy(() => import('./pages/FamilyDetailPage'))
const HeadphonesPage = lazy(() => import('./pages/HeadphonesPage'))
const HeadphoneDetailPage = lazy(() => import('./pages/HeadphoneDetailPage'))
const RecoveryListPage = lazy(() => import('./pages/RecoveryPages').then((mod) => ({ default: mod.RecoveryListPage })))
const RecoveryDetailPage = lazy(() => import('./pages/RecoveryPages').then((mod) => ({ default: mod.RecoveryDetailPage })))
const NotificationsPage = lazy(() => import('./pages/NotificationPages').then((mod) => ({ default: mod.NotificationsPage })))
const NewNotificationPage = lazy(() => import('./pages/NotificationPages').then((mod) => ({ default: mod.NewNotificationPage })))
const SupportPage = lazy(() => import('./pages/SupportPage'))
const TeamPage = lazy(() => import('./pages/TeamPages').then((mod) => ({ default: mod.TeamPage })))
const RolesPage = lazy(() => import('./pages/TeamPages').then((mod) => ({ default: mod.RolesPage })))
const InvitePage = lazy(() => import('./pages/TeamPages').then((mod) => ({ default: mod.InvitePage })))
const ActivityPage = lazy(() => import('./pages/ActivityAndDataPages').then((mod) => ({ default: mod.ActivityPage })))
const DataRequestsPage = lazy(() => import('./pages/ActivityAndDataPages').then((mod) => ({ default: mod.DataRequestsPage })))

function Guard() {
  const { user, loading } = useAuth()
  if (loading) return <LoadingState />
  if (!user) return <Navigate to="/login" replace />
  return <Outlet />
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<LoadingState />}>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/two-factor" element={<TwoFactorPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route element={<Guard />}>
                <Route element={<AppShell />}>
                  <Route path="/" element={<DashboardPage />} />
                  <Route path="/families" element={<FamiliesPage />} />
                  <Route path="/families/:id" element={<FamilyDetailPage />} />
                  <Route path="/headphones" element={<HeadphonesPage />} />
                  <Route path="/headphones/:id" element={<HeadphoneDetailPage />} />
                  <Route path="/recovery" element={<RecoveryListPage />} />
                  <Route path="/recovery/:id" element={<RecoveryDetailPage />} />
                  <Route path="/support" element={<SupportPage />} />
                  <Route path="/notifications" element={<NotificationsPage />} />
                  <Route path="/notifications/new" element={<NewNotificationPage />} />
                  <Route path="/data-requests" element={<DataRequestsPage />} />
                  <Route path="/team" element={<TeamPage />} />
                  <Route path="/team/roles" element={<RolesPage />} />
                  <Route path="/team/invite" element={<InvitePage />} />
                  <Route path="/activity" element={<ActivityPage />} />
                  <Route path="*" element={<NotFoundState />} />
                </Route>
              </Route>
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  )
}
