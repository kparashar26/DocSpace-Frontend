import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'

interface State {
  error: Error | null
}

/** Catches render errors so one broken page doesn't blank the whole app. */
export default class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled UI error:', error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-canvas p-6 text-center">
        <h1 className="text-2xl font-bold text-fg">Something went wrong</h1>
        <p className="max-w-md text-sm text-muted">
          An unexpected error occurred. Reloading usually fixes it.
        </p>
        <button
          onClick={() => window.location.assign('/')}
          className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-fg hover:bg-primary-hover"
        >
          Reload DocSpace
        </button>
      </div>
    )
  }
}
