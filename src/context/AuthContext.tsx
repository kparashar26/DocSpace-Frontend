import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  getCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
} from '../api/auth'
import { onUnauthorizedEvent, tokenStorage } from '../lib/storage'
import type { LoginRequest, RegisterRequest, User } from '../types/auth'
import { AuthContext, type AuthContextValue } from './auth-context'

export interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(() =>
    Boolean(tokenStorage.getToken()),
  )

  useEffect(() => {
    const unsubscribe = onUnauthorizedEvent(() => {
      tokenStorage.clearToken()
      setUser(null)
      setIsLoading(false)
    })

    return unsubscribe
  }, [])

  useEffect(() => {
    const token = tokenStorage.getToken()
    if (!token) {
      return
    }

    let mounted = true

    getCurrentUser()
      .then((currentUser) => {
        if (mounted) {
          setUser(currentUser)
        }
      })
      .catch(() => {
        if (!mounted) {
          return
        }

        // Clear invalid or unverified sessions on startup.
        tokenStorage.clearToken()
        setUser(null)
      })
      .finally(() => {
        if (mounted) {
          setIsLoading(false)
        }
      })

    return () => {
      mounted = false
    }
  }, [])

  const login = useCallback(async (payload: LoginRequest): Promise<User> => {
    const response = await loginUser(payload)
    tokenStorage.setToken(response.access_token)
    setUser(response.user)
    return response.user
  }, [])

  const register = useCallback(
    async (payload: RegisterRequest): Promise<User> => {
      return registerUser(payload)
    },
    [],
  )

  const logout = useCallback(async (): Promise<void> => {
    try {
      if (tokenStorage.getToken()) {
        await logoutUser()
      }
    } catch {
      // Clear the local session even if backend token revocation fails
      // (for example, an already-expired token or temporary 503 Redis outage).
    } finally {
      tokenStorage.clearToken()
      setUser(null)
    }
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: user !== null,
      isLoading,
      login,
      register,
      logout,
    }),
    [user, isLoading, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
