import { useCallback, useRef, useState } from 'react'
import { Bell } from 'lucide-react'
import { useApp } from '../store/context'
import { useDismiss } from '../lib/useDismiss'
import { formatTime } from '../lib/format'

interface NotificationsMenuProps {
  /** `page` matches the buttons in the page header and opens downward. */
  variant?: 'sidebar' | 'page'
}

export default function NotificationsMenu({ variant = 'page' }: NotificationsMenuProps) {
  const { notices, markAllRead, clearNotices } = useApp()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setOpen(false), [])
  useDismiss(ref, open, close)

  const unread = notices.filter((n) => !n.read).length
  const isPage = variant === 'page'

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
        aria-expanded={open}
        aria-haspopup="true"
        title="Notifications"
        className={
          isPage
            ? 'relative flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-surface text-muted transition-colors hover:bg-surface-2 hover:text-fg'
            : 'relative flex h-9 w-9 items-center justify-center rounded-lg text-sidebar-muted transition-colors hover:bg-sidebar-hover hover:text-white'
        }
      >
        <Bell size={18} aria-hidden />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold text-white">
            {unread}
          </span>
        )}
      </button>

      {open && (
        <div
          className={`absolute z-50 w-[min(20rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-line bg-surface shadow-xl ${
            isPage ? 'top-full left-0 mt-2 sm:right-0 sm:left-auto' : 'bottom-full left-0 mb-2'
          }`}
        >
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h2 className="text-sm font-semibold text-fg">Notifications</h2>
            <div className="flex gap-3 text-xs font-medium">
              <button
                onClick={markAllRead}
                disabled={unread === 0}
                className="text-primary-soft-fg hover:underline disabled:opacity-40"
              >
                Mark all read
              </button>
              <button
                onClick={clearNotices}
                disabled={notices.length === 0}
                className="text-muted hover:text-danger-soft-fg disabled:opacity-40"
              >
                Clear
              </button>
            </div>
          </div>

          <div className="max-h-72 overflow-y-auto">
            {notices.length === 0 ? (
              <p className="p-6 text-center text-sm text-muted">You're all caught up.</p>
            ) : (
              notices.map((n) => (
                <div
                  key={n.id}
                  className={`border-b border-line px-4 py-3 last:border-0 ${n.read ? '' : 'bg-primary-soft'}`}
                >
                  <p className="text-sm text-fg">{n.text}</p>
                  <p className="mt-1 text-xs text-muted">{formatTime(n.at)}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}