import { useId, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { AlertCircle, CheckCircle2, Eye, EyeOff } from 'lucide-react'
import { normalizeApiError } from '../api/errors'
import { AuthShell } from '../components/auth/AuthShell'
import { Button } from '../components/ui/Button'
import { useAuth } from '../hooks/useAuth'

interface LoginLocationState {
  from?: {
    pathname?: string
    search?: string
    hash?: string
  }
  registeredEmail?: string
  registeredMessage?: string
}

interface LoginFormErrors {
  email?: string
  password?: string
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validateEmail(value: string): string | undefined {
  const trimmed = value.trim()
  if (!trimmed) {
    return 'Email address is required.'
  }
  if (!EMAIL_REGEX.test(trimmed)) {
    return 'Enter a valid email address.'
  }
  return undefined
}

function validatePassword(value: string): string | undefined {
  if (!value) {
    return 'Password is required.'
  }
  if (value.length > 128) {
    return 'Password cannot exceed 128 characters.'
  }
  return undefined
}

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const state = (location.state as LoginLocationState | null) ?? null

  const [email, setEmail] = useState(state?.registeredEmail ?? '')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<LoginFormErrors>({})
  const [apiError, setApiError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const emailId = useId()
  const emailErrorId = useId()
  const passwordId = useId()
  const passwordErrorId = useId()

  const registeredMessage = state?.registeredMessage
  const destination = state?.from?.pathname
    ? `${state.from.pathname}${state.from.search ?? ''}${state.from.hash ?? ''}`
    : '/'

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setApiError(null)

    const nextErrors: LoginFormErrors = {
      email: validateEmail(email),
      password: validatePassword(password),
    }

    if (nextErrors.email || nextErrors.password) {
      setFieldErrors(nextErrors)
      return
    }

    setFieldErrors({})
    setIsSubmitting(true)

    try {
      await login({
        email: email.trim(),
        password,
      })
      navigate(destination, { replace: true })
    } catch (error) {
      const normalized = normalizeApiError(error)
      if (normalized.status === 401) {
        setApiError('Invalid email or password. Please check your credentials.')
      } else if (normalized.status === 503) {
        setApiError(
          normalized.detail ||
            'Authentication service is temporarily unavailable. Please try again shortly.',
        )
      } else {
        setApiError(normalized.detail)
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthShell
      title="Sign in to DocSpace"
      subtitle="Enter your email and password to access your workspace."
      footer={
        <>
          Don&apos;t have an account?{' '}
          <Link
            to="/register"
            className="font-medium text-indigo-600 hover:text-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            Create an account
          </Link>
        </>
      }
    >
      {registeredMessage && (
        <div
          role="status"
          className="mb-5 flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-900"
        >
          <CheckCircle2
            className="mt-0.5 size-4 shrink-0 text-emerald-600"
            aria-hidden="true"
          />
          <span>{registeredMessage}</span>
        </div>
      )}

      {apiError && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-900"
        >
          <AlertCircle
            className="mt-0.5 size-4 shrink-0 text-rose-600"
            aria-hidden="true"
          />
          <span>{apiError}</span>
        </div>
      )}

      <form onSubmit={(event) => void handleSubmit(event)} noValidate className="space-y-4">
        <div>
          <label
            htmlFor={emailId}
            className="block text-sm font-medium text-slate-700"
          >
            Email address
          </label>
          <input
            id={emailId}
            name="email"
            type="email"
            autoComplete="username"
            spellCheck={false}
            enterKeyHint="next"
            required
            value={email}
            onChange={(event) => {
              setEmail(event.target.value)
              if (fieldErrors.email) {
                setFieldErrors((prev) => ({ ...prev, email: undefined }))
              }
            }}
            onBlur={() => {
              if (email.trim()) {
                setFieldErrors((prev) => ({
                  ...prev,
                  email: validateEmail(email),
                }))
              }
            }}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? emailErrorId : undefined}
            className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-2 focus:outline-offset-0 focus:outline-indigo-600 sm:text-sm"
            placeholder="you@company.com"
          />
          {fieldErrors.email && (
            <p id={emailErrorId} className="mt-1.5 text-xs text-rose-600">
              {fieldErrors.email}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor={passwordId}
            className="block text-sm font-medium text-slate-700"
          >
            Password
          </label>
          <div className="relative mt-1.5">
            <input
              id={passwordId}
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              enterKeyHint="done"
              required
              value={password}
              onChange={(event) => {
                setPassword(event.target.value)
                if (fieldErrors.password) {
                  setFieldErrors((prev) => ({ ...prev, password: undefined }))
                }
              }}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={fieldErrors.password ? passwordErrorId : undefined}
              className="block w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-10 pl-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-2 focus:outline-offset-0 focus:outline-indigo-600 sm:text-sm"
              placeholder="Enter your password"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-pressed={showPassword}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              {showPassword ? (
                <EyeOff className="size-4" aria-hidden="true" />
              ) : (
                <Eye className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {fieldErrors.password && (
            <p id={passwordErrorId} className="mt-1.5 text-xs text-rose-600">
              {fieldErrors.password}
            </p>
          )}
        </div>

        <Button
          type="submit"
          size="lg"
          isLoading={isSubmitting}
          className="mt-2 w-full"
        >
          Sign in
        </Button>
      </form>
    </AuthShell>
  )
}
