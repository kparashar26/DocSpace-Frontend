import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { LogIn, LogOut, Menu, User as UserIcon } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { getRoleBadgeTone, getRouteMeta } from './navConfig'

export interface TopbarProps {
  drawerId: string
  isMobileMenuOpen: boolean
  onOpenMobileMenu: () => void
}

export function Topbar({
  drawerId,
  isMobileMenuOpen,
  onOpenMobileMenu,
}: TopbarProps) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  const { title, subtitle } = getRouteMeta(pathname)

  async function handleLogout() {
    setIsLoggingOut(true)
    try {
      await logout()
      navigate('/login', { replace: true })
    } finally {
      setIsLoggingOut(false)
    }
  }

  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          aria-expanded={isMobileMenuOpen}
          aria-controls={drawerId}
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 lg:hidden"
        >
          <Menu className="size-4" aria-hidden="true" />
        </button>

        <div className="min-w-0">
          <h1 className="truncate text-sm font-semibold text-slate-900 sm:text-base">
            {title}
          </h1>
          <p className="hidden truncate text-xs text-slate-500 sm:block">
            {subtitle}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2.5">
        {user ? (
          <>
            <div className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/80 px-2.5 py-1 sm:flex">
              <UserIcon
                className="size-3.5 shrink-0 text-slate-500"
                aria-hidden="true"
              />
              <span className="max-w-36 truncate text-xs font-medium text-slate-800">
                {user.name}
              </span>
              <Badge tone={getRoleBadgeTone(user.role)} className="capitalize">
                {user.role}
              </Badge>
            </div>

            <Button
              variant="secondary"
              size="sm"
              isLoading={isLoggingOut}
              leftIcon={<LogOut className="size-3.5" aria-hidden="true" />}
              onClick={() => void handleLogout()}
            >
              Sign out
            </Button>
          </>
        ) : (
          <>
            <Link
              to="/login"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-xs transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              <LogIn className="size-3.5 text-slate-500" aria-hidden="true" />
              <span>Sign in</span>
            </Link>
            <Link
              to="/register"
              className="hidden h-8 items-center rounded-lg bg-indigo-600 px-3 text-xs font-medium text-white shadow-xs transition-colors hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 sm:inline-flex"
            >
              Get started
            </Link>
          </>
        )}
      </div>
    </header>
  )
}
