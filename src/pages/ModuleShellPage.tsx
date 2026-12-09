import { Link } from 'react-router'
import { Layers } from 'lucide-react'
import { Badge } from '../components/ui/Badge'

export interface ModuleShellPageProps {
  title: string
  milestone: string
  description: string
  endpoints: string[]
}

export function ModuleShellPage({
  title,
  milestone,
  description,
  endpoints,
}: ModuleShellPageProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="flex size-9 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
          <Layers className="size-4" aria-hidden="true" />
        </div>
        <Badge tone="neutral">{milestone}</Badge>
      </div>

      <h2 className="mt-4 text-lg font-semibold tracking-tight text-slate-900">
        {title}
      </h2>
      <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-600">
        {description}
      </p>

      <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-4">
        <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
          Verified Backend Endpoints
        </p>
        <ul className="mt-2.5 space-y-1.5 font-mono text-xs text-slate-700">
          {endpoints.map((endpoint) => (
            <li key={endpoint}>{endpoint}</li>
          ))}
        </ul>
      </div>

      <div className="mt-6">
        <Link
          to="/"
          className="inline-flex h-9 items-center rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 shadow-xs transition-colors hover:bg-slate-50"
        >
          Back to Overview
        </Link>
      </div>
    </div>
  )
}
