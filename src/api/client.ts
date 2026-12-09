import axios from 'axios'
import { emitUnauthorizedEvent, tokenStorage } from '../lib/storage'
import { normalizeApiError } from './errors'

const rawBaseUrl = import.meta.env.VITE_API_BASE_URL as string | undefined
export const API_BASE_URL = (rawBaseUrl?.trim() || 'http://127.0.0.1:8000').replace(
  /\/+$/,
  '',
)

/**
 * Central Axios instance for all DocSpace API calls.
 * Automatically attaches Bearer tokens and normalizes FastAPI error responses.
 */
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30_000,
  headers: {
    Accept: 'application/json',
  },
})

apiClient.interceptors.request.use((config) => {
  const token = tokenStorage.getToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const normalized = normalizeApiError(error)

    if (normalized.status === 401) {
      const requestUrl = axios.isAxiosError(error)
        ? error.config?.url ?? ''
        : ''
      // Do not trigger global session expiration on failed login attempts.
      const isAuthLogin = requestUrl.endsWith('/auth/login')
      if (!isAuthLogin && tokenStorage.getToken()) {
        tokenStorage.clearToken()
        emitUnauthorizedEvent()
      }
    }

    return Promise.reject(normalized)
  },
)
