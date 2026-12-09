const ACCESS_TOKEN_KEY = 'docspace_access_token'
const UNAUTHORIZED_EVENT = 'docspace:unauthorized'

/**
 * Persist and retrieve the JWT access token from localStorage.
 */
export const tokenStorage = {
  getToken(): string | null {
    try {
      return window.localStorage.getItem(ACCESS_TOKEN_KEY)
    } catch {
      return null
    }
  },

  setToken(token: string): void {
    try {
      window.localStorage.setItem(ACCESS_TOKEN_KEY, token)
    } catch {
      // Ignore storage failures in restricted browser modes.
    }
  },

  clearToken(): void {
    try {
      window.localStorage.removeItem(ACCESS_TOKEN_KEY)
    } catch {
      // Ignore storage failures in restricted browser modes.
    }
  },
}

/**
 * Notify subscribers (e.g. AuthProvider) when an API call fails with 401.
 */
export function emitUnauthorizedEvent(): void {
  window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT))
}

export function onUnauthorizedEvent(handler: () => void): () => void {
  window.addEventListener(UNAUTHORIZED_EVENT, handler)
  return () => window.removeEventListener(UNAUTHORIZED_EVENT, handler)
}
