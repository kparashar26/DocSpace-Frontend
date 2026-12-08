import type { HTMLAttributes, ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '../../lib/cn'

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('rounded-xl border border-line bg-surface shadow-sm', className)}
      {...props}
    />
  )
}

interface StatCardProps {
  title: string
  value: string
  icon: LucideIcon
  hint?: ReactNode
  /** Small trend text, e.g. "+12.5%" */
  trend?: string
  onClick?: () => void
}

export function StatCard({ title, value, icon: Icon, hint, trend, onClick }: StatCardProps) {
  const body = (
    <>
      <div className="flex items-start justify-between">
        <div className="rounded-lg bg-primary-soft p-2.5 text-primary-soft-fg">
          <Icon size={20} aria-hidden />
        </div>
        {trend && <span className="text-xs font-semibold text-success-soft-fg">{trend}</span>}
      </div>
      <p className="mt-4 text-sm text-muted">{title}</p>
      <p className="mt-1 text-2xl font-bold text-fg">{value}</p>
      {hint && <div className="mt-2 text-xs text-muted">{hint}</div>}
    </>
  )

  const cls =
    'flex h-full w-full flex-col justify-start rounded-xl border border-line bg-surface p-5 text-left shadow-sm'
  return onClick ? (
    <button
      type="button"
      onClick={onClick}
      className={cn(cls, 'transition hover:border-primary/40 hover:shadow-md')}
    >
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  )
}
