export type RoleName = 'admin' | 'editor' | 'viewer' | (string & {})

export interface User {
  id: string
  name: string
  email: string
  role: RoleName
}

export interface RegisterRequest {
  name: string
  email: string
  password: string
}

export interface LoginRequest {
  email: string
  password: string
}

export interface TokenResponse {
  access_token: string
  token_type: 'bearer'
  user: User
}

export interface LogoutResponse {
  message: string
}
