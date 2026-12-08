import { Navigate, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuth } from './AuthContext'
import { homeFor, type Role } from './roles'

/** Route guard: sends signed-out users to /login and wrong-role users to their own home. */
export default function RequireRole({ allow, children }: { allow: Role[]; children: ReactNode }) {
  const { session } = useAuth()
  const location = useLocation()

  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (!allow.includes(session.role)) return <Navigate to={homeFor(session.role)} replace />
  return children
}
