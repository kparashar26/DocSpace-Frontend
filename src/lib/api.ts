import axios from 'axios'

export const USE_DEMO = import.meta.env.VITE_USE_DEMO_API !== 'false'

const TOKEN_KEY = 'docspace.token'
export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

export const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:8000',
  timeout: 15_000,
})

http.interceptors.request.use((config) => {
  const token = tokenStore.get()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

/** AuthProvider registers this so a 401 anywhere logs the user out. */
let onUnauthorized: () => void = () => {}
export const setUnauthorizedHandler = (fn: () => void) => (onUnauthorized = fn)

http.interceptors.response.use(
  (res) => res,
  (error) => {
    // Ignore 401 from the login call itself (wrong password is not "session expired")
    if (error.response?.status === 401 && !error.config?.url?.includes('/auth/login')) {
      tokenStore.clear()
      onUnauthorized()
    }
    return Promise.reject(error)
  },
)

/** Turns any thrown error into a message safe to show the user. */
export function errorMessage(err: unknown, fallback = 'Something went wrong.'): string {
  const detail = (err as { response?: { data?: { detail?: unknown } } })?.response?.data?.detail
  return typeof detail === 'string' ? detail : fallback
}