export type Role = 'admin' | 'editor' | 'viewer'

export function toRole(raw: string): Role {
  const r = raw.toLowerCase()
  if (r === 'admin' || r === 'administrator') return 'admin'
  if (r === 'editor') return 'editor'
  return 'viewer' // safest default for unknown roles
}

export const ROLE_LABEL: Record<Role, string> = {
  admin: 'Administrator',
  editor: 'Editor',
  viewer: 'Viewer',
}

/** Where each role lands after signing in. */
export const homeFor = (role: Role): string =>
  role === 'admin' ? '/admin' : role === 'viewer' ? '/viewer' : '/app'

export interface Session {
  id: string
  name: string
  email: string
  role: Role
}