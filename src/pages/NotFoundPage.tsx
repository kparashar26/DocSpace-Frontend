import { Link } from 'react-router'
import { FileQuestion } from 'lucide-react'
import { EmptyState } from '../components/ui/StateFeedback'

export function NotFoundPage() {
  return (
    <EmptyState
      icon={<FileQuestion className="size-5" aria-hidden="true" />}
      title="Page not found"
      description="The route you requested does not exist in DocSpace."
      action={
        <Link
          to="/"
          className="inline-flex h-9 items-center rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
        >
          Return to Overview
        </Link>
      }
    />
  )
}
