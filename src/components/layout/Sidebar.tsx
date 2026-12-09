import { useEffect, useRef } from 'react'
import { NavLink, useLocation } from 'react-router'
import { BookOpenCheck, X } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { cn } from '../../lib/cn'
import { Badge } from '../ui/Badge'
import { getRoleBadgeTone, NAV_ITEMS, type NavItem } from './navConfig'

export interface SidebarProps {
  drawerId: string
  isMobileOpen: boolean
  onCloseMobile: () => void
}

function SidebarNavGroup({
  title,
  items,
  onNavigate,
}: {
  title: string
  items: NavItem[]
  onNavigate?: () => void
}) {
  return (
    <div>
      <p className="px-3 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
        {title}
      </p>
      <ul className="mt-1.5 space-y-1">
        {items.map((item) => {
          const Icon = item.icon
          return (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.to === '/'}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    'group flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
                    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600',
                    isActive
                      ? 'bg-indigo-50/80 font-medium text-indigo-950'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={cn(
                        'size-4 shrink-0 transition-colors',
                        isActive
                          ? 'text-indigo-600'
                          : 'text-slate-400 group-hover:text-slate-700',
                      )}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                  </>
                )}
              </NavLink>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function SidebarContent({
  onCloseMobile,
  showCloseButton,
}: {
  onCloseMobile?: () => void
  showCloseButton?: boolean
}) {
  const { user } = useAuth()

  const workspaceItems = NAV_ITEMS.filter(
    (item) => item.section === 'workspace',
  )
  const adminItems = NAV_ITEMS.filter((item) => item.section === 'admin')

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200 px-4">
        <NavLink
          to="/"
          onClick={onCloseMobile}
          className="flex items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        >
          <span className="flex size-8 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
            <BookOpenCheck className="size-4" aria-hidden="true" />
          </span>
          <span className="text-sm font-semibold tracking-tight text-slate-900">
            DocSpace
          </span>
        </NavLink>

        {showCloseButton && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            autoFocus
            className="inline-flex size-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <nav
        aria-label="Primary navigation"
        className="flex-1 space-y-6 overflow-y-auto px-3 py-5"
      >
        <SidebarNavGroup
          title="Workspace"
          items={workspaceItems}
          onNavigate={onCloseMobile}
        />
        <SidebarNavGroup
          title="Administration"
          items={adminItems}
          onNavigate={onCloseMobile}
        />
      </nav>

      <div className="border-t border-slate-200 p-4">
        {user ? (
          <div className="rounded-lg bg-slate-50 px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-xs font-medium text-slate-900">
                {user.name}
              </p>
              <Badge tone={getRoleBadgeTone(user.role)} className="capitalize">
                {user.role}
              </Badge>
            </div>
            <p className="mt-0.5 truncate text-[11px] text-slate-500">
              {user.email}
            </p>
          </div>
        ) : (
          <div className="rounded-lg bg-slate-50 px-3 py-2.5">
            <p className="text-xs font-medium text-slate-700">DocSpace</p>
            <p className="mt-0.5 text-[11px] text-slate-500">Not signed in</p>
          </div>
        )}
      </div>
    </div>
  )
}

export function Sidebar({
  drawerId,
  isMobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const { pathname } = useLocation()

  // Close mobile drawer on route transitions.
  useEffect(() => {
    onCloseMobile()
  }, [pathname, onCloseMobile])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) {
      return
    }

    if (isMobileOpen && !dialog.open) {
      dialog.showModal()
    } else if (!isMobileOpen && dialog.open) {
      dialog.close()
    }
  }, [isMobileOpen])

  return (
    <>
      {/* Persistent desktop sidebar */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-slate-200">
        <SidebarContent />
      </aside>

      {/* Accessible modal <dialog> navigation drawer for mobile and tablet */}
      <dialog
        ref={dialogRef}
        id={drawerId}
        aria-label="Navigation menu"
        className="mobile-drawer lg:hidden"
        onCancel={(event) => {
          event.preventDefault()
          onCloseMobile()
        }}
        onClick={(event) => {
          // Light-dismiss when clicking the dimmed backdrop outside the panel.
          if (event.target === dialogRef.current) {
            onCloseMobile()
          }
        }}
      >
        <div className="mobile-drawer-panel h-full w-72 max-w-[82dvw] border-r border-slate-200 shadow-xl">
          <SidebarContent onCloseMobile={onCloseMobile} showCloseButton />
        </div>
      </dialog>
    </>
  )
}
