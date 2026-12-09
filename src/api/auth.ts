import type {
  LoginRequest,
  LogoutResponse,
  RegisterRequest,
  TokenResponse,
  User,
} from '../types/auth'
import { apiClient } from './client'

export async function registerUser(payload: RegisterRequest): Promise<User> {
  const { data } = await apiClient.post<User>('/auth/register', payload)
  return data
}

export async function loginUser(payload: LoginRequest): Promise<TokenResponse> {
  const { data } = await apiClient.post<TokenResponse>('/auth/login', payload)
  return data
}

export async function logoutUser(): Promise<LogoutResponse> {
  const { data } = await apiClient.post<LogoutResponse>('/auth/logout')
  return data
}

export async function getCurrentUser(): Promise<User> {
  const { data } = await apiClient.get<User>('/auth/me')
  return data
}
