import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { AuthContext, type AuthState } from './AuthContext'
import { toRole, type Session } from './roles'
import { authApi } from '../api/auth'
import { setUnauthorizedHandler, tokenStore } from '../api/http'
import type { ApiUser } from '../api/types'

const toSession = (u: ApiUser): Session => ({
  id: u.id,
  name: u.name,
  email: u.email,
  role: toRole(u.role),
})

/**
 * The token is the only thing stored. On startup we ask the API
 * "who is this?" (/auth/me), so name and role always come from the server.
 */
export default function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(() => tokenStore.get() !== null)

  // Restore the session from a saved token.
  useEffect(() => {
    if (!tokenStore.get()) return
    let cancelled = false
    authApi
      .me()
      .then((user) => !cancelled && setSession(toSession(user)))
      .catch(() => tokenStore.clear())
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [])

  // Any 401 from the API signs the user out.
  useEffect(() => {
    setUnauthorizedHandler(() => setSession(null))
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const res = await authApi.login(email.trim(), password)
    tokenStore.set(res.access_token)
    const next = toSession(res.user)
    setSession(next)
    return next
  }, [])

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
      /* token may already be invalid: sign out locally anyway */
    }
    tokenStore.clear()
    setSession(null)
  }, [])

  const value = useMemo<AuthState>(
    () => ({ session, loading, login, logout }),
    [session, loading, login, logout],
  )

  return (
    <AuthContext.Provider value={value}>
      {loading ? (
        <div className="flex min-h-dvh items-center justify-center text-sm text-muted">
          Loading…
        </div>
      ) : (
        children
      )}
    </AuthContext.Provider>
  )
}