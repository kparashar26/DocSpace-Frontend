
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Layers3, LogOut, X } from 'lucide-react'
import { NAV, type Area } from './nav'
import { useAuth } from '../auth/AuthContext'
import { ROLE_LABEL } from '../auth/roles'
import { useApp } from '../store/context'
import { cn } from '../lib/cn'
import { initials } from '../lib/format'

interface SidebarProps {
  area: Area
  open: boolean
  onClose: () => void
}

export default function Sidebar({ area, open, onClose }: SidebarProps) {
  const { session, logout } = useAuth()
  const { profile } = useApp()
  const config = NAV[area]
  const { pathname } = useLocation()

  const displayName = profile.name
  const roleLabel = session ? ROLE_LABEL[session.role] : ''

  const profilePath = `/${area}/profile`

  const profileCard = (
    <>
      {profile.avatar ? (
        <img
          src={profile.avatar}
          alt=""
          className="h-9 w-9 shrink-0 rounded-full object-cover"
        />
      ) : (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-white">
          {initials(displayName)}
        </div>
      )}

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-white">
          {displayName}
        </p>
        <p className="truncate text-xs text-sidebar-muted">
          {roleLabel}
        </p>
      </div>
    </>
  )

  const handleLogout = () => {
    const confirmed = window.confirm(
      'Are you sure you want to logout from DocSpace?',
    )

    if (confirmed) {
      onClose()
      logout()
    }
  }

  return (
    <>
      {/* Mobile backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-overlay lg:hidden"
          aria-hidden
          onClick={onClose}
        />
      )}

      <aside
        aria-label="Primary"
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col bg-sidebar px-4 py-6 text-sidebar-fg transition-transform duration-200 lg:static lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        {/* Logo */}
        <div className="mb-8 flex items-center justify-between px-2">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-primary p-2 text-white">
              <Layers3 size={22} aria-hidden />
            </div>

            <div>
              <p className="text-lg leading-tight font-bold">DocSpace</p>
              <p className="text-xs text-sidebar-muted">
                {config.subtitle}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Close menu"
            className="rounded-lg p-1.5 text-sidebar-muted hover:bg-sidebar-hover hover:text-white lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-7 overflow-y-auto">
          {config.sections.map((section) => (
            <div key={section.title}>
              <p className="mb-2 px-3 text-xs font-semibold tracking-wider text-sidebar-muted uppercase">
                {section.title}
              </p>

              <ul className="space-y-1">
                {section.items.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      onClick={onClose}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm transition-colors',
                          isActive ||
                            item.also?.some((p) => pathname.startsWith(p))
                            ? 'bg-primary font-medium text-white'
                            : 'text-sidebar-muted hover:bg-sidebar-hover hover:text-white',
                        )
                      }
                    >
                      <item.icon size={18} aria-hidden />
                      {item.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        {/* Profile and logout */}
        <div className="mt-4 border-t border-sidebar-line pt-4">
          <Link
            to={profilePath}
            onClick={onClose}
            title="View profile"
            className="flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-sidebar-hover"
          >
            {profileCard}
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="mt-2 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-sidebar-muted transition-colors hover:bg-sidebar-hover hover:text-white"
          >
            <LogOut size={17} aria-hidden />
            Logout
          </button>
        </div>
      </aside>
    </>
  )
}
