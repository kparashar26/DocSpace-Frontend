import type { ReactNode } from 'react'
import { AlertCircle, Inbox, Loader2, ShieldAlert } from 'lucide-react'
import { Button } from './Button'

export interface LoadingStateProps {
  title?: string
  description?: string
}

export function LoadingState({
  title = 'Loading...',
  description,
}: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-12 text-center"
    >
      <Loader2
        className="size-6 animate-spin text-indigo-600"
        aria-hidden="true"
      />
      <p className="mt-3 text-sm font-medium text-slate-900">{title}</p>
      {description && (
        <p className="mt-1 max-w-md text-xs text-slate-500">{description}</p>
      )}
    </div>
  )
}

export interface EmptyStateProps {
  icon?: ReactNode
  title: string
  description: string
  action?: ReactNode
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
      <div className="flex size-10 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
        {icon ?? <Inbox className="size-5" aria-hidden="true" />}
      </div>
      <h2 className="mt-3 text-sm font-semibold text-slate-900">{title}</h2>
      <p className="mt-1 max-w-md text-sm text-slate-500">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export interface ErrorStateProps {
  title?: string
  message: string
  onRetry?: () => void
}

export function ErrorState({
  title = 'Something went wrong',
  message,
  onRetry,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-xl border border-rose-200 bg-rose-50/70 p-5 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-3">
        <AlertCircle
          className="mt-0.5 size-5 shrink-0 text-rose-600"
          aria-hidden="true"
        />
        <div>
          <h2 className="text-sm font-semibold text-rose-950">{title}</h2>
          <p className="mt-0.5 text-sm text-rose-800">{message}</p>
        </div>
      </div>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  )
}

export interface AccessDeniedStateProps {
  message?: string
}

export function AccessDeniedState({
  message = 'You do not have permission to access this resource. Contact an administrator if you need elevated access.',
}: AccessDeniedStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-xl border border-amber-200 bg-amber-50/60 px-6 py-10 text-center"
    >
      <div className="flex size-10 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
        <ShieldAlert className="size-5" aria-hidden="true" />
      </div>
      <h2 className="mt-3 text-sm font-semibold text-slate-900">
        Access restricted
      </h2>
      <p className="mt-1 max-w-md text-sm text-slate-600">{message}</p>
    </div>
  )
}
