import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  RefreshCw,
  ServerCrash,
} from 'lucide-react'
import { API_BASE_URL } from '../api/client'
import { normalizeApiError } from '../api/errors'
import { getApiHealth } from '../api/health'
import { NAV_ITEMS } from '../components/layout/navConfig'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { useAuth } from '../hooks/useAuth'

type HealthStatus =
  | { state: 'checking' }
  | { state: 'online'; statusText: string }
  | { state: 'offline'; errorMessage: string }

export function DashboardPage() {
  const { user } = useAuth()
  const [health, setHealth] = useState<HealthStatus>({ state: 'checking' })

  useEffect(() => {
    let mounted = true

    getApiHealth()
      .then((response) => {
        if (mounted) {
          setHealth({ state: 'online', statusText: response.status })
        }
      })
      .catch((error: unknown) => {
        const normalized = normalizeApiError(error)
        if (mounted) {
          setHealth({ state: 'offline', errorMessage: normalized.detail })
        }
      })

    return () => {
      mounted = false
    }
  }, [])

  const handleRecheck = useCallback(async () => {
    setHealth({ state: 'checking' })
    try {
      const response = await getApiHealth()
      setHealth({ state: 'online', statusText: response.status })
    } catch (error) {
      const normalized = normalizeApiError(error)
      setHealth({ state: 'offline', errorMessage: normalized.detail })
    }
  }, [])

  const moduleItems = NAV_ITEMS.filter((item) => item.to !== '/')

  return (
    <div className="space-y-8">
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="info">Signed in</Badge>
              {user && (
                <Badge tone="neutral" className="capitalize">
                  Role: {user.role}
                </Badge>
              )}
            </div>
            <h2 className="mt-3 text-xl font-semibold tracking-tight text-slate-900">
              {user ? `Welcome back, ${user.name}` : 'Welcome to DocSpace'}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              Authentication and session management are active. Workspace
              modules are being built sequentially against the FastAPI backend.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Link
              to="/documents"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
            >
              <span>Explore modules</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            {health.state === 'online' ? (
              <CheckCircle2
                className="mt-0.5 size-5 shrink-0 text-emerald-600"
                aria-hidden="true"
              />
            ) : health.state === 'offline' ? (
              <ServerCrash
                className="mt-0.5 size-5 shrink-0 text-rose-600"
                aria-hidden="true"
              />
            ) : (
              <Activity
                className="mt-0.5 size-5 shrink-0 animate-pulse text-indigo-600"
                aria-hidden="true"
              />
            )}

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium text-slate-900">
                  FastAPI Backend Connection
                </span>
                {health.state === 'online' && (
                  <Badge tone="success">Connected ({health.statusText})</Badge>
                )}
                {health.state === 'checking' && (
                  <Badge tone="neutral">Checking...</Badge>
                )}
                {health.state === 'offline' && (
                  <Badge tone="danger">Unavailable</Badge>
                )}
              </div>
              <p className="mt-0.5 truncate font-mono text-xs text-slate-500">
                {API_BASE_URL}/health
              </p>
              {health.state === 'offline' && (
                <p className="mt-1 text-xs text-rose-700">
                  {health.errorMessage}
                </p>
              )}
            </div>
          </div>

          <Button
            variant="secondary"
            size="sm"
            isLoading={health.state === 'checking'}
            leftIcon={<RefreshCw className="size-3.5" aria-hidden="true" />}
            onClick={() => void handleRecheck()}
          >
            Re-check
          </Button>
        </div>
      </section>

      <section aria-labelledby="modules-heading">
        <div className="mb-4 flex items-center justify-between">
          <h3
            id="modules-heading"
            className="text-sm font-semibold tracking-tight text-slate-900"
          >
            Application Modules
          </h3>
          <span className="text-xs text-slate-500">
            Milestone-based rollout
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {moduleItems.map((item) => {
            const Icon = item.icon
            return (
              <Link
                key={item.to}
                to={item.to}
                className="group flex items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300 hover:bg-slate-50/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
              >
                <div className="flex min-w-0 items-start gap-3.5">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 group-hover:border-indigo-200 group-hover:bg-indigo-50 group-hover:text-indigo-600">
                    <Icon className="size-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">
                        {item.label}
                      </span>
                      <Badge tone="neutral">Pending</Badge>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500">
                      {item.description}
                    </p>
                  </div>
                </div>
                <ArrowRight
                  className="mt-1 size-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-600"
                  aria-hidden="true"
                />
              </Link>
            )
          })}
        </div>
      </section>
    </div>
  )
}
