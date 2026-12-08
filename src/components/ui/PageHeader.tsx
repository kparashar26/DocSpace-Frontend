import type { ReactNode } from 'react'
import NotificationsMenu from '../../layouts/NotificationsMenu'

interface PageHeaderProps {
  title: string
  description?: string
  actions?: ReactNode
}

export default function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight text-fg">{title}</h1>
        {description && <p className="mt-1.5 text-sm text-muted">{description}</p>}
      </div>

      {/* Notifications sit on the left of the page buttons (Upload, New chat, ...) */}
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <NotificationsMenu variant="page" />
        {actions}
      </div>
    </div>
  )
}