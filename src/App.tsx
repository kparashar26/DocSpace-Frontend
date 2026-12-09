import { BrowserRouter, Route, Routes } from 'react-router'
import {
  ProtectedRoute,
  PublicOnlyRoute,
} from './components/auth/ProtectedRoute'
import { AppLayout } from './components/layout/AppLayout'
import { AuthProvider } from './context/AuthContext'
import { DashboardPage } from './pages/DashboardPage'
import { LoginPage } from './pages/LoginPage'
import { ModuleShellPage } from './pages/ModuleShellPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { RegisterPage } from './pages/RegisterPage'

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
              <Route
                path="documents"
                element={
                  <ModuleShellPage
                    title="Documents Library"
                    milestone="Milestone 3 · Next step"
                    description="Will support uploading PDF, DOCX, and TXT files (up to 25 MB), optional workspace assignment, search, status/workspace filtering, metadata inspection, authenticated file download, and authorized deletion."
                    endpoints={[
                      'GET /documents',
                      'POST /documents/upload',
                      'GET /documents/{document_id}',
                      'GET /documents/{document_id}/download',
                      'DELETE /documents/{document_id}',
                    ]}
                  />
                }
              />
              <Route
                path="workspaces"
                element={
                  <ModuleShellPage
                    title="Workspaces"
                    milestone="Milestone 4 · Not yet implemented"
                    description="Will allow listing globally shared workspaces, viewing workspace details, and creating, renaming, or deleting workspaces where authorized."
                    endpoints={[
                      'GET /workspaces',
                      'POST /workspaces',
                      'GET /workspaces/{workspace_id}',
                      'PATCH /workspaces/{workspace_id}',
                      'DELETE /workspaces/{workspace_id}',
                    ]}
                  />
                }
              />
              <Route
                path="chat"
                element={
                  <ModuleShellPage
                    title="AI Chat"
                    milestone="Milestone 5 · Not yet implemented"
                    description="Will support creating, listing, renaming, and deleting conversations, asking questions scoped by document or workspace, and inspecting grounded citations."
                    endpoints={[
                      'GET /chat/conversations',
                      'POST /chat/conversations',
                      'GET /chat/conversations/{conversation_id}',
                      'PATCH /chat/conversations/{conversation_id}',
                      'DELETE /chat/conversations/{conversation_id}',
                      'GET /chat/conversations/{conversation_id}/messages',
                      'POST /chat/conversations/{conversation_id}/messages',
                    ]}
                  />
                }
              />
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
