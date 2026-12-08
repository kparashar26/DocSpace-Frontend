
import { useState } from 'react'
import {
  Bell,
  Bot,
  Building2,
  Save,
  ShieldCheck,
  Clock3,
  LockKeyhole,
  Settings2,
  Database,
  CheckCircle2,
  Info,
} from 'lucide-react'
import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

import Button from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import {
  SelectField,
  SwitchRow,
  TextArea,
  TextField,
} from '../components/ui/Form'
import PageHeader from '../components/ui/PageHeader'
import { useApp } from '../store/context'

function Section({
  icon: Icon,
  title,
  description,
  children,
  className = '',
}: {
  icon: LucideIcon
  title: string
  description: string
  children: ReactNode
  className?: string
}) {
  return (
    <Card className={`h-full p-5 sm:p-6 ${className}`}>
      <div className="mb-5 flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary-soft-fg">
          <Icon size={19} aria-hidden />
        </div>

        <div className="min-w-0">
          <h2 className="text-base font-semibold text-fg">{title}</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            {description}
          </p>
        </div>
      </div>

      {children}
    </Card>
  )
}

const AI_INFO = [
  {
    label: 'AI provider',
    value: 'Ollama',
    icon: Bot,
  },
  {
    label: 'Embedding model',
    value: 'BAAI/bge-m3',
    icon: Database,
  },
  {
    label: 'Vector database',
    value: 'Qdrant',
    icon: Database,
  },
]

export default function AdminSettings() {
  const { toast } = useApp()

  const [org, setOrg] = useState({
    name: 'DocSpace',
    email: 'admin@docspace.com',
    description: 'Document Management and AI Platform',
  })

  const [prefs, setPrefs] = useState({
    notifications: true,
    emailUpdates: false,
    maintenanceMode: false,
  })

  const [security, setSecurity] = useState({
    twoFactor: true,
    sessionTimeout: '30',
  })

  const [dirty, setDirty] = useState(false)

  const touch = () => setDirty(true)

  const saveSettings = () => {
    setDirty(false)
    toast('Settings saved')
  }

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <PageHeader
        title="Settings"
        description="Manage your organization, security and platform preferences."
      />

      {/* Overview banner */}
      <div className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary-soft-fg">
            <Settings2 size={21} />
          </div>

          <div>
            <h2 className="font-semibold text-fg">
              Platform configuration
            </h2>
            <p className="mt-0.5 text-sm text-muted">
              Control how DocSpace works across your organization.
            </p>
          </div>
        </div>

        <div className="flex w-fit items-center gap-2 rounded-full border border-success/20 bg-success/10 px-3 py-1.5">
          <CheckCircle2 size={15} className="text-success-soft-fg" />
          <span className="text-xs font-medium text-success-soft-fg">
            Platform configured
          </span>
        </div>
      </div>

      {/* Main settings grid */}
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-2">

        {/* Organization */}
        <Section
          icon={Building2}
          title="Organization details"
          description="Manage your organization's basic information."
        >
          <div className="space-y-4">
            <TextField
              label="Organization name"
              value={org.name}
              onChange={(e) => {
                setOrg({ ...org, name: e.target.value })
                touch()
              }}
            />

            <TextField
              label="Admin email"
              type="email"
              value={org.email}
              onChange={(e) => {
                setOrg({ ...org, email: e.target.value })
                touch()
              }}
            />

            <TextArea
              label="Organization description"
              rows={3}
              value={org.description}
              onChange={(e) => {
                setOrg({ ...org, description: e.target.value })
                touch()
              }}
            />
          </div>
        </Section>

        {/* Application preferences */}
        <Section
          icon={Bell}
          title="Application preferences"
          description="Manage notifications and platform availability."
        >
          <div className="divide-y divide-line">
            <div className="py-3 first:pt-0">
              <SwitchRow
                title="System notifications"
                description="Receive notifications about platform activity."
                checked={prefs.notifications}
                onChange={(v) => {
                  setPrefs({ ...prefs, notifications: v })
                  touch()
                }}
              />
            </div>

            <div className="py-3">
              <SwitchRow
                title="Email updates"
                description="Receive important updates through email."
                checked={prefs.emailUpdates}
                onChange={(v) => {
                  setPrefs({ ...prefs, emailUpdates: v })
                  touch()
                }}
              />
            </div>

            <div className="py-3 last:pb-0">
              <SwitchRow
                title="Maintenance mode"
                description="Mark the platform as under maintenance."
                checked={prefs.maintenanceMode}
                onChange={(v) => {
                  setPrefs({ ...prefs, maintenanceMode: v })
                  touch()
                }}
              />
            </div>
          </div>
        </Section>

        {/* Security */}
        <Section
          icon={ShieldCheck}
          title="Security settings"
          description="Configure authentication and session security."
        >
          <div className="space-y-5">
            <div className="flex items-center gap-3 rounded-xl bg-surface-2 p-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary-soft-fg">
                <LockKeyhole size={17} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-fg">
                  Account protection
                </p>
                <p className="mt-0.5 text-xs text-muted">
                  Additional security for administrator accounts.
                </p>
              </div>
            </div>

            <SwitchRow
              title="Two-factor authentication"
              description="Require an additional verification step during sign-in."
              checked={security.twoFactor}
              onChange={(v) => {
                setSecurity({ ...security, twoFactor: v })
                touch()
              }}
            />

            <div className="border-t border-line pt-4">
              <div className="mb-2 flex items-center gap-2">
                <Clock3 size={16} className="text-muted" />
                <span className="text-sm font-medium text-fg">
                  Session timeout
                </span>
              </div>

              <SelectField
                label="Automatically end inactive sessions"
                className="max-w-full"
                value={security.sessionTimeout}
                onChange={(e) => {
                  setSecurity({
                    ...security,
                    sessionTimeout: e.target.value,
                  })
                  touch()
                }}
              >
                <option value="15">15 minutes</option>
                <option value="30">30 minutes</option>
                <option value="60">60 minutes</option>
                <option value="120">2 hours</option>
              </SelectField>

              <p className="mt-2 text-xs text-muted">
                Applies to inactive user sessions.
              </p>
            </div>
          </div>
        </Section>

        {/* AI configuration */}
        <Section
          icon={Bot}
          title="AI configuration"
          description="View the AI services currently configured for DocSpace."
        >
          <div className="mb-4 flex items-center justify-between rounded-xl border border-success/20 bg-success/5 p-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-success/10 text-success-soft-fg">
                <CheckCircle2 size={18} />
              </div>

              <div>
                <p className="text-sm font-semibold text-fg">
                  AI services
                </p>
                <p className="text-xs text-muted">
                  Configuration status
                </p>
              </div>
            </div>

            <span className="rounded-full bg-success/10 px-2.5 py-1 text-xs font-medium text-success-soft-fg">
              Configured
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {AI_INFO.map(({ label, value, icon: Icon }) => (
              <div
                key={label}
                className="rounded-xl border border-line bg-surface-2/60 p-3.5"
              >
                <div className="mb-3 flex items-center justify-between">
                  <Icon size={17} className="text-muted" />
                  <CheckCircle2
                    size={15}
                    className="text-success-soft-fg"
                  />
                </div>

                <p className="text-xs text-muted">{label}</p>
                <p className="mt-1 break-words text-sm font-semibold text-fg">
                  {value}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-lg bg-surface-2 p-3">
            <Info size={15} className="mt-0.5 shrink-0 text-muted" />
            <p className="text-xs leading-relaxed text-muted">
              AI configuration is displayed for information only.
              Changes to AI services must be managed through the backend.
            </p>
          </div>
        </Section>
      </div>

      {/* Save settings */}
      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div>
          <p className="text-sm font-semibold text-fg">
            Save your changes
          </p>
          <p className="mt-1 text-xs text-muted">
            {dirty
              ? 'You have unsaved changes.'
              : 'Your settings are up to date.'}
          </p>
        </div>

        <Button
          size="lg"
          disabled={!dirty}
          onClick={saveSettings}
        >
          <Save size={17} aria-hidden />
          Save settings
        </Button>
      </div>

      {/* Demo notice */}
      <div className="flex items-start gap-2 px-1">
        <Info size={14} className="mt-0.5 shrink-0 text-muted" />
        <p className="text-xs leading-relaxed text-muted">
          Frontend demo only. Settings are not yet persisted or applied to a backend.
        </p>
      </div>
    </div>
  )
}
