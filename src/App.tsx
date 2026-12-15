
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
import { NotFoundPage } from './pages/NotFoundPage'
import { RegisterPage } from './pages/RegisterPage'
import { WorkspacesPage } from './pages/WorkspacesPage'
import { ChatPage } from './pages/ChatPage'
import { AdminPage } from './pages/AdminPage'

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Routes available only to users who are not signed in. */}
          <Route element={<PublicOnlyRoute />}>
            <Route path="login" element={<LoginPage />} />
            <Route path="register" element={<RegisterPage />} />
          </Route>

          {/* All routes below require an authenticated session. */}
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route index element={<DashboardPage />} />

              <Route path="documents" element={<DocumentsPage />} />

              <Route path="workspaces" element={<WorkspacesPage />} />

              <Route path="chat" element={<ChatPage />} />

              {/* Administration now uses the real backend-connected page. */}
              <Route path="admin" element={<AdminPage />} />

              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
