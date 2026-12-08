import { useState } from 'react'
import type { FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Layers3 } from 'lucide-react'
import Button from '../components/ui/Button'
import { TextField } from '../components/ui/Form'
import { useAuth } from '../auth/AuthContext'
import { homeFor } from '../auth/roles'
import { errorMessage, USE_DEMO } from '../api/http'

const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@docspace.dev' },
  { label: 'Editor', email: 'editor@docspace.dev' },
  { label: 'Viewer', email: 'viewer@docspace.dev' },
]

export default function Login() {
  const { session, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (session) return <Navigate to={homeFor(session.role)} replace />

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Please enter a valid email address.')
    if (!password) return setError('Please enter your password.')
    setError('')
    setBusy(true)
    try {
      const user = await login(email, password)
      const home = homeFor(user.role)
      navigate(from && from.startsWith(home) ? from : home, { replace: true })
    } catch (err) {
      const offline = (err as { response?: unknown })?.response === undefined
      setError(
        offline
          ? 'Cannot reach the server. Please try again.'
          : errorMessage(err, 'Sign in failed.'),
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-canvas p-4">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="rounded-2xl bg-primary p-3 text-white shadow-lg">
            <Layers3 size={30} aria-hidden />
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-fg">Sign in to DocSpace</h1>
          <p className="mt-1.5 text-sm text-muted">Upload documents and chat with them using AI.</p>
        </div>

        <form
          onSubmit={submit}
          noValidate
          className="space-y-4 rounded-xl border border-line bg-surface p-6 shadow-sm"
        >
          <TextField
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <TextField
            label="Password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          {error && (
            <p role="alert" className="text-sm text-danger-soft-fg">
              {error}
            </p>
          )}

          <Button type="submit" size="lg" className="w-full" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>

        {USE_DEMO && (
          <div className="mt-4 rounded-xl border border-line bg-surface p-4 text-sm">
            <p className="font-medium text-fg">Demo accounts (password: demo1234)</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {DEMO_ACCOUNTS.map((a) => (
                <button
                  key={a.email}
                  type="button"
                  onClick={() => {
                    setEmail(a.email)
                    setPassword('demo1234')
                  }}
                  className="rounded-full border border-line px-3 py-1 text-fg hover:border-primary hover:bg-primary-soft"
                >
                  {a.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}