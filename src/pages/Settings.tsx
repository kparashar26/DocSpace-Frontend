
import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import {
  Bell,
  CheckCircle2,
  LockKeyhole,
  Mail,
  Monitor,
  Moon,
  Palette,
  Shield,
  Sun,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import Button from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { SwitchRow, TextField } from '../components/ui/Form'
import PageHeader from '../components/ui/PageHeader'
import { useApp, type Theme } from '../store/context'
import { cn } from '../lib/cn'

const THEMES: {
  value: Theme
  label: string
  description: string
  icon: LucideIcon
}[] = [
  {
    value: 'light',
    label: 'Light',
    description: 'Bright and clean',
    icon: Sun,
  },
  {
    value: 'dark',
    label: 'Dark',
    description: 'Easy on the eyes',
    icon: Moon,
  },
  {
    value: 'system',
    label: 'System',
    description: 'Match your device',
    icon: Monitor,
  },
]

function Section({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: LucideIcon
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <Card className="p-5 sm:p-6">
      <div className="mb-6 flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary-soft-fg">
          <Icon size={19} aria-hidden />
        </span>

        <div className="min-w-0">
          <h2 className="font-semibold text-fg">{title}</h2>
          <p className="mt-1 text-sm text-muted">{description}</p>
        </div>
      </div>

      {children}
    </Card>
  )
}

export default function Settings() {
  const { prefs, updatePrefs, toast } = useApp()

  const [pw, setPw] = useState({
    current: '',
    next: '',
    confirm: '',
  })

  const [pwError, setPwError] = useState('')

  const changePassword = (e: FormEvent) => {
    e.preventDefault()

    if (!pw.current) {
      return setPwError('Enter your current password.')
    }

    if (pw.next.length < 8) {
      return setPwError('New password must be at least 8 characters.')
    }

    if (pw.next !== pw.confirm) {
      return setPwError('The new passwords do not match.')
    }

    setPwError('')
    setPw({ current: '', next: '', confirm: '' })
    toast('Password updated (demo)')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Customize your workspace experience, notifications and account security."
      />

      {/* Settings overview */}
      <div className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft text-primary-soft-fg">
              <Palette size={23} aria-hidden />
            </div>

            <div>
              <h2 className="font-semibold text-fg">
                Personal preferences
              </h2>
              <p className="mt-1 text-sm text-muted">
                Make DocSpace work the way you like.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start rounded-full border border-line bg-surface-2 px-3 py-1.5 text-xs font-medium text-muted sm:self-center">
            <CheckCircle2 size={14} className="text-success" />
            Changes saved automatically
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {/* Notifications */}
        <Section
          icon={Bell}
          title="Notifications"
          description="Choose how you want to stay informed."
        >
          <div className="space-y-5">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 rounded-lg bg-surface-2 p-2 text-muted">
                <Bell size={17} aria-hidden />
              </span>

              <div className="min-w-0 flex-1">
                <SwitchRow
                  title="Push notifications"
                  description="Receive alerts about workspace activity."
                  checked={prefs.notifications}
                  onChange={(v) => updatePrefs({ notifications: v })}
                />
              </div>
            </div>

            <div className="border-t border-line" />

            <div className="flex items-start gap-3">
              <span className="mt-0.5 rounded-lg bg-surface-2 p-2 text-muted">
                <Mail size={17} aria-hidden />
              </span>

              <div className="min-w-0 flex-1">
                <SwitchRow
                  title="Email updates"
                  description="Receive important updates through email."
                  checked={prefs.emailUpdates}
                  onChange={(v) => updatePrefs({ emailUpdates: v })}
                />
              </div>
            </div>
          </div>
        </Section>

        {/* Appearance */}
        <Section
          icon={Palette}
          title="Appearance"
          description="Choose the theme that feels right for you."
        >
          <div
            role="radiogroup"
            aria-label="Theme"
            className="grid grid-cols-1 gap-3 sm:grid-cols-3"
          >
            {THEMES.map(({ value, label, description, icon: Icon }) => {
              const active = prefs.theme === value

              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => updatePrefs({ theme: value })}
                  className={cn(
                    'flex flex-col items-center justify-center gap-2 rounded-xl border p-4 text-center transition-all',
                    active
                      ? 'border-primary bg-primary-soft text-primary-soft-fg shadow-sm'
                      : 'border-line bg-surface text-muted hover:border-primary/40 hover:bg-surface-2 hover:text-fg',
                  )}
                >
                  <Icon size={22} aria-hidden />

                  <span className="text-sm font-semibold">
                    {label}
                  </span>

                  <span className="text-xs opacity-75">
                    {description}
                  </span>
                </button>
              )
            })}
          </div>
        </Section>

        {/* Security */}
        <div className="xl:col-span-2">
          <Section
            icon={Shield}
            title="Security"
            description="Keep your account secure by updating your password regularly."
          >
            <form
              onSubmit={changePassword}
              className="space-y-5"
              noValidate
            >
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <TextField
                  label="Current password"
                  type="password"
                  autoComplete="current-password"
                  value={pw.current}
                  onChange={(e) => {
                    setPw({ ...pw, current: e.target.value })
                    setPwError('')
                  }}
                />

                <TextField
                  label="New password"
                  type="password"
                  autoComplete="new-password"
                  hint="At least 8 characters."
                  value={pw.next}
                  onChange={(e) => {
                    setPw({ ...pw, next: e.target.value })
                    setPwError('')
                  }}
                />

                <TextField
                  label="Confirm new password"
                  type="password"
                  autoComplete="new-password"
                  value={pw.confirm}
                  onChange={(e) => {
                    setPw({ ...pw, confirm: e.target.value })
                    setPwError('')
                  }}
                />
              </div>

              {pwError && (
                <p
                  role="alert"
                  className="rounded-lg border border-danger/20 bg-danger/5 px-3 py-2 text-sm text-danger-soft-fg"
                >
                  {pwError}
                </p>
              )}

              <div className="flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2 text-xs text-muted">
                  <LockKeyhole size={15} aria-hidden />
                  Use at least 8 characters for your new password.
                </div>

                <Button type="submit">
                  Update password
                </Button>
              </div>
            </form>
          </Section>
        </div>
      </div>

      <p className="text-center text-xs text-muted">
        Your preferences are saved automatically. Password updates are currently demo-only.
      </p>
    </div>
  )
}
