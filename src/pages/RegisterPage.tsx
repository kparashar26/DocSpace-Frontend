import { useId, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { AlertCircle, Eye, EyeOff } from 'lucide-react'
import { normalizeApiError } from '../api/errors'
import { AuthShell } from '../components/auth/AuthShell'
import { Button } from '../components/ui/Button'
import { useAuth } from '../hooks/useAuth'

interface RegisterFormErrors {
  name?: string
  email?: string
  password?: string
  confirmPassword?: string
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validateName(value: string): string | undefined {
  const trimmed = value.trim()
  if (!trimmed) {
    return 'Full name is required.'
  }
  if (trimmed.length > 100) {
    return 'Name cannot exceed 100 characters.'
  }
  return undefined
}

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
  if (value.length < 8) {
    return 'Password must be at least 8 characters.'
  }
  if (value.length > 128) {
    return 'Password cannot exceed 128 characters.'
  }
  return undefined
}

function validateConfirmPassword(
  password: string,
  confirmPassword: string,
): string | undefined {
  if (!confirmPassword) {
    return 'Please confirm your password.'
  }
  if (confirmPassword !== password) {
    return 'Passwords do not match.'
  }
  return undefined
}

export function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<RegisterFormErrors>({})
  const [apiError, setApiError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const nameId = useId()
  const nameErrorId = useId()
  const emailId = useId()
  const emailErrorId = useId()
  const passwordId = useId()
  const passwordHelpId = useId()
  const passwordErrorId = useId()
  const confirmId = useId()
  const confirmErrorId = useId()

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setApiError(null)

    const nextErrors: RegisterFormErrors = {
      name: validateName(name),
      email: validateEmail(email),
      password: validatePassword(password),
      confirmPassword: validateConfirmPassword(password, confirmPassword),
    }

    if (
      nextErrors.name ||
      nextErrors.email ||
      nextErrors.password ||
      nextErrors.confirmPassword
    ) {
      setFieldErrors(nextErrors)
      return
    }

    setFieldErrors({})
    setIsSubmitting(true)

    try {
      const createdUser = await register({
        name: name.trim(),
        email: email.trim(),
        password,
      })

      navigate('/login', {
        replace: true,
        state: {
          registeredEmail: createdUser.email,
          registeredMessage:
            'Account created successfully. Registration does not issue an access token, so please sign in to continue.',
        },
      })
    } catch (error) {
      const normalized = normalizeApiError(error)
      if (normalized.status === 409) {
        const message =
          normalized.detail || 'An account with this email already exists.'
        setFieldErrors((prev) => ({ ...prev, email: message }))
        setApiError(message)
      } else if (normalized.status === 422) {
        setApiError(
          normalized.detail ||
            'Please verify your name, email, and password (minimum 8 characters).',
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
      title="Create your DocSpace account"
      subtitle="New accounts start with the standard viewer role."
      footer={
        <>
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-medium text-indigo-600 hover:text-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            Sign in
          </Link>
        </>
      }
    >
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

      <form
        onSubmit={(event) => void handleSubmit(event)}
        noValidate
        className="space-y-4"
      >
        <div>
          <label
            htmlFor={nameId}
            className="block text-sm font-medium text-slate-700"
          >
            Full name
          </label>
          <input
            id={nameId}
            name="name"
            type="text"
            autoComplete="name"
            enterKeyHint="next"
            required
            maxLength={100}
            value={name}
            onChange={(event) => {
              setName(event.target.value)
              if (fieldErrors.name) {
                setFieldErrors((prev) => ({ ...prev, name: undefined }))
              }
            }}
            onBlur={() => {
              if (name) {
                setFieldErrors((prev) => ({ ...prev, name: validateName(name) }))
              }
            }}
            aria-invalid={Boolean(fieldErrors.name)}
            aria-describedby={fieldErrors.name ? nameErrorId : undefined}
            className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-2 focus:outline-offset-0 focus:outline-indigo-600 sm:text-sm"
            placeholder="Alex Rivera"
          />
          {fieldErrors.name && (
            <p id={nameErrorId} className="mt-1.5 text-xs text-rose-600">
              {fieldErrors.name}
            </p>
          )}
        </div>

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
              autoComplete="new-password"
              enterKeyHint="next"
              required
              minLength={8}
              maxLength={128}
              value={password}
              onChange={(event) => {
                const nextPassword = event.target.value
                setPassword(nextPassword)
                if (fieldErrors.password) {
                  setFieldErrors((prev) => ({ ...prev, password: undefined }))
                }
                if (fieldErrors.confirmPassword && confirmPassword) {
                  setFieldErrors((prev) => ({
                    ...prev,
                    confirmPassword: validateConfirmPassword(
                      nextPassword,
                      confirmPassword,
                    ),
                  }))
                }
              }}
              onBlur={() => {
                if (password) {
                  setFieldErrors((prev) => ({
                    ...prev,
                    password: validatePassword(password),
                  }))
                }
              }}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={
                fieldErrors.password
                  ? `${passwordHelpId} ${passwordErrorId}`
                  : passwordHelpId
              }
              className="block w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-10 pl-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-2 focus:outline-offset-0 focus:outline-indigo-600 sm:text-sm"
              placeholder="At least 8 characters"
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
          <p id={passwordHelpId} className="mt-1.5 text-xs text-slate-500">
            Must be at least 8 characters long.
          </p>
          {fieldErrors.password && (
            <p id={passwordErrorId} className="mt-1 text-xs text-rose-600">
              {fieldErrors.password}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor={confirmId}
            className="block text-sm font-medium text-slate-700"
          >
            Confirm password
          </label>
          <div className="relative mt-1.5">
            <input
              id={confirmId}
              name="confirmPassword"
              type={showConfirmPassword ? 'text' : 'password'}
              autoComplete="new-password"
              enterKeyHint="done"
              required
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value)
                if (fieldErrors.confirmPassword) {
                  setFieldErrors((prev) => ({
                    ...prev,
                    confirmPassword: undefined,
                  }))
                }
              }}
              onBlur={() => {
                if (confirmPassword) {
                  setFieldErrors((prev) => ({
                    ...prev,
                    confirmPassword: validateConfirmPassword(
                      password,
                      confirmPassword,
                    ),
                  }))
                }
              }}
              aria-invalid={Boolean(fieldErrors.confirmPassword)}
              aria-describedby={
                fieldErrors.confirmPassword ? confirmErrorId : undefined
              }
              className="block w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-10 pl-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-2 focus:outline-offset-0 focus:outline-indigo-600 sm:text-sm"
              placeholder="Re-enter your password"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-pressed={showConfirmPassword}
              aria-label={
                showConfirmPassword
                  ? 'Hide confirm password'
                  : 'Show confirm password'
              }
              className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              {showConfirmPassword ? (
                <EyeOff className="size-4" aria-hidden="true" />
              ) : (
                <Eye className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {fieldErrors.confirmPassword && (
            <p id={confirmErrorId} className="mt-1.5 text-xs text-rose-600">
              {fieldErrors.confirmPassword}
            </p>
          )}
        </div>

        <Button
          type="submit"
          size="lg"
          isLoading={isSubmitting}
          className="mt-2 w-full"
        >
          Create account
        </Button>
      </form>
    </AuthShell>
  )
}
