
import { lazy, Suspense } from 'react'
import type { ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AuthProvider from './auth/AuthProvider'
import RequireRole from './auth/RequireRole'
import { useAuth } from './auth/AuthContext'
import { homeFor } from './auth/roles'
import AppProvider from './store/AppProvider'
import AppShell from './layouts/AppShell'
import ErrorBoundary from './components/ErrorBoundary'

import Login from './pages/Login'
import NotFound from './pages/NotFound'
import Dashboard from './pages/Dashboard'
import Documents from './pages/Documents'
import Upload from './pages/Upload'
import AIChat from './pages/AIChat'
import ChatHistory from './pages/ChatHistory'
import Profile from './pages/Profile'
import Settings from './pages/Settings'

import AdminOverview from './admin/AdminOverview'
import UserManagement from './admin/UserManagement'
import RolesPermissions from './admin/RolesPermissions'
import Workspaces from './admin/Workspaces'
import AdminSettings from './admin/AdminSettings'

const AIAnalytics = lazy(() => import('./admin/AIAnalytics'))

function RootRedirect() {
  const { session } = useAuth()
  return <Navigate to={session ? homeFor(session.role) : '/login'} replace />
}

function UserScopedStore({ children }: { children: ReactNode }) {
  const { session } = useAuth()
  return <AppProvider key={session?.id ?? 'anon'}>{children}</AppProvider>
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <UserScopedStore>
            <Routes>
              <Route path="/" element={<RootRedirect />} />
              <Route path="/login" element={<Login />} />

              {/* Editors */}
              <Route
                path="/app"
                element={
                  <RequireRole allow={['editor', 'admin']}>
                    <AppShell area="app" />
                  </RequireRole>
                }
              >
                <Route index element={<Dashboard />} />
                <Route
                  path="documents"
                  element={<Documents hideDownload />}
                />
                <Route path="upload" element={<Upload />} />
                <Route path="chat" element={<AIChat />} />
                <Route path="chat/:chatId" element={<AIChat />} />
                <Route path="history" element={<ChatHistory />} />
                <Route path="profile" element={<Profile />} />
                <Route path="settings" element={<Settings />} />
              </Route>

              {/* Viewers */}
              <Route
                path="/viewer"
                element={
                  <RequireRole allow={['viewer', 'admin']}>
                    <AppShell area="viewer" />
                  </RequireRole>
                }
              >
                <Route index element={<Dashboard readOnly />} />
                <Route
                  path="documents"
                  element={<Documents readOnly />}
                />
                <Route path="upload" element={<Upload />} />
                <Route path="chat" element={<AIChat />} />
                <Route path="chat/:chatId" element={<AIChat />} />
                <Route path="history" element={<ChatHistory readOnly />} />
                <Route path="profile" element={<Profile />} />
                <Route path="settings" element={<Settings />} />
              </Route>

              {/* Administrators */}
              <Route
                path="/admin"
                element={
                  <RequireRole allow={['admin']}>
                    <AppShell area="admin" />
                  </RequireRole>
                }
              >
                <Route index element={<AdminOverview />} />

                {/* Admin profile uses the admin layout */}
                <Route path="profile" element={<Profile />} />

                <Route path="users" element={<UserManagement />} />
                <Route path="roles" element={<RolesPermissions />} />
                <Route
                  path="documents"
                  element={<Documents title="Documents" />}
                />
                <Route path="upload" element={<Upload />} />
                <Route path="workspaces" element={<Workspaces />} />

                <Route
                  path="analytics"
                  element={
                    <Suspense
                      fallback={
                        <p className="py-10 text-center text-sm text-muted">
                          Loading…
                        </p>
                      }
                    >
                      <AIAnalytics />
                    </Suspense>
                  }
                />

                <Route path="settings" element={<AdminSettings />} />
              </Route>

              <Route path="*" element={<NotFound />} />
            </Routes>
          </UserScopedStore>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  )
}
