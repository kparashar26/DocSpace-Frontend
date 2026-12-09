
import { BrowserRouter, Route, Routes } from 'react-router'
import {
  ProtectedRoute,
  PublicOnlyRoute,
} from './components/auth/ProtectedRoute'
import { AppLayout } from './components/layout/AppLayout'
import { AuthProvider } from './context/AuthContext'
import { DashboardPage } from './pages/DashboardPage'
import { DocumentsPage } from './pages/DocumentsPage'
import { LoginPage } from './pages/LoginPage'
import { ModuleShellPage } from './pages/ModuleShellPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { RegisterPage } from './pages/RegisterPage'
import { WorkspacesPage } from './pages/WorkspacesPage'
import { ChatPage } from './pages/ChatPage'

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<PublicOnlyRoute />}>
            <Route path="login" element={<LoginPage />} />
            <Route path="register" element={<RegisterPage />} />
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route index element={<DashboardPage />} />

              <Route path="documents" element={<DocumentsPage />} />

              <Route path="workspaces" element={<WorkspacesPage />} />

              <Route path="chat" element={<ChatPage />} />

              <Route
                path="admin"
                element={
                  <ModuleShellPage
                    title="Admin Console"
                    milestone="Milestone 6 · Not yet implemented"
                    description="Will provide system statistics, recent activity feed, user role assignment, and role-permission matrix management."
                    endpoints={[
                      'GET /admin/dashboard/stats',
                      'GET /admin/dashboard/activity',
                      'GET /admin/users',
                      'PATCH /admin/users/{user_id}/role',
                      'GET /admin/roles',
                      'GET /admin/permissions',
                      'GET /admin/roles/{role_id}/permissions',
                      'PUT /admin/roles/{role_id}/permissions',
                    ]}
                  />
                }
              />

              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
