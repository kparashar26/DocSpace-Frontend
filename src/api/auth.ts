import { http, USE_DEMO } from './http'
import type { ApiUser, TokenResponse } from './types'

export interface AuthApi {
  login(email: string, password: string): Promise<TokenResponse>
  me(): Promise<ApiUser>
  logout(): Promise<void>
}

// ---------- real backend ----------
const realAuth: AuthApi = {
  login: async (email, password) =>
    (await http.post<TokenResponse>('/auth/login', { email, password })).data,
  me: async () => (await http.get<ApiUser>('/auth/me')).data,
  logout: async () => {
    await http.post('/auth/logout')
  },
}

// ---------- demo ----------
const DEMO_PASSWORD = 'demo1234'
const DEMO_USERS: ApiUser[] = [
  { id: 'u-1', name: 'Tarun Chuphal', email: 'admin@docspace.dev', role: 'admin' },
  { id: 'u-2', name: 'Priya Sharma', email: 'editor@docspace.dev', role: 'editor' },
  { id: 'u-3', name: 'Rahul Verma', email: 'viewer@docspace.dev', role: 'viewer' },
]
const delay = (ms = 400) => new Promise((r) => setTimeout(r, ms))

const demoAuth: AuthApi = {
  async login(email, password) {
    await delay()
    const user = DEMO_USERS.find((u) => u.email === email.toLowerCase())
    if (!user || password !== DEMO_PASSWORD) {
      // Same shape as an axios error so the UI handles both identically
      throw { response: { status: 401, data: { detail: 'Invalid email or password' } } }
    }
    return { access_token: `demo-token-${user.id}`, token_type: 'bearer', user }
  },
  async me() {
    await delay(150)
    const id = localStorage.getItem('docspace.token')?.replace('demo-token-', '')
    const user = DEMO_USERS.find((u) => u.id === id)
    if (!user) throw { response: { status: 401, data: { detail: 'Not authenticated' } } }
    return user
  },
  async logout() {
    await delay(100)
  },
}

export const authApi: AuthApi = USE_DEMO ? demoAuth : realAuth