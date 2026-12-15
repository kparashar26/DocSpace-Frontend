
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Clock3,
  FileText,
  RefreshCw,
  Search,
  Shield,
  Users,
  Workflow,
} from 'lucide-react'

import { useAuth } from '../hooks/useAuth'
import { ApiError } from '../api/errors'

import {
  getAdminActivity,
  getAdminPermissions,
  getAdminRoles,
  getAdminStats,
  getAdminUsers,
  getRolePermissions,
  updateAdminUserRole,
  updateRolePermissions,
} from '../api/admin'

import type {
  AdminActivityItem,
  AdminDashboardStats,
  AdminPermission,
  AdminRole,
  AdminUser,
} from '../types/admin'

import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'

// ------------------------------------------------------------
// Types and constants
// ------------------------------------------------------------

type AdminTab = 'overview' | 'users' | 'roles' | 'activity'

const TABS: Array<{ id: AdminTab; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'users', label: 'User Management' },
  { id: 'roles', label: 'Roles & Permissions' },
  { id: 'activity', label: 'Activity' },
]

// ------------------------------------------------------------
// General helpers
// ------------------------------------------------------------

function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 403) {
      return 'Your account does not have the users.manage permission. Contact an administrator if you need access.'
    }

    if (error.status === 401) {
      return 'Your session has expired. Please sign in again.'
    }

    return error.detail
  }

  if (error instanceof Error) {
    return error.message
  }

  return 'Something went wrong. Please try again.'
}

function formatDate(value: string): string {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return '—'
  }

  return date.toLocaleString([], {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat().format(value)
}

function roleTone(
  role: string,
): 'neutral' | 'info' | 'success' | 'warning' {
  switch (role.toLowerCase()) {
    case 'admin':
      return 'info'
    case 'editor':
      return 'success'
    case 'viewer':
      return 'warning'
    default:
      return 'neutral'
  }
}

function eventLabel(eventType: string): string {
  const labels: Record<string, string> = {
    user_registered: 'User registered',
    document_uploaded: 'Document uploaded',
    document_imported: 'Document imported',
    workspace_created: 'Workspace created',
    conversation_created: 'Conversation created',
    chat_message_sent: 'Chat message sent',
  }

  return labels[eventType] ?? eventType.replaceAll('_', ' ')
}

function eventTone(
  eventType: string,
): 'neutral' | 'info' | 'success' | 'warning' {
  if (eventType === 'user_registered') return 'success'
  if (eventType.startsWith('document_')) return 'info'
  if (eventType === 'chat_message_sent') return 'warning'
  return 'neutral'
}

// ------------------------------------------------------------
// Reusable UI components
// ------------------------------------------------------------

function SectionHeading({
  title,
  description,
  action,
}: {
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-base font-semibold text-slate-900">
          {title}
        </h2>
        <p className="mt-1 text-sm text-slate-500">{description}</p>
      </div>

      {action}
    </div>
  )
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
    >
      <AlertCircle className="mt-0.5 size-4 shrink-0" />
      <span>{message}</span>
    </div>
  )
}

function EmptyState({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
      <p className="text-sm font-semibold text-slate-800">{title}</p>
      <p className="mt-1 text-sm text-slate-500">{description}</p>
    </div>
  )
}

function MetricCard({
  label,
  value,
  icon: Icon,
  description,
}: {
  label: string
  value: number
  icon: typeof Users
  description: string
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span className="flex size-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
          <Icon className="size-4" />
        </span>
      </div>

      <p className="mt-3 text-2xl font-semibold tracking-tight text-slate-900">
        {formatNumber(value)}
      </p>

      <p className="mt-1 text-xs text-slate-500">{description}</p>
    </div>
  )
}

function LoadingPanel({ label = 'Loading data...' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-12 text-sm text-slate-500">
      <RefreshCw className="size-4 animate-spin" />
      {label}
    </div>
  )
}

// ------------------------------------------------------------
// Overview tab
// ------------------------------------------------------------

function OverviewTab({
  stats,
  activity,
  onOpenActivity,
}: {
  stats: AdminDashboardStats | null
  activity: AdminActivityItem[]
  onOpenActivity: () => void
}) {
  if (!stats) {
    return (
      <EmptyState
        title="Dashboard statistics unavailable"
        description="The backend did not return dashboard statistics."
      />
    )
  }

  const statuses = [
    {
      label: 'Ready',
      value: stats.documents_by_status.ready,
      tone: 'success' as const,
    },
    {
      label: 'Processing',
      value: stats.documents_by_status.processing,
      tone: 'info' as const,
    },
    {
      label: 'Pending',
      value: stats.documents_by_status.pending,
      tone: 'warning' as const,
    },
    {
      label: 'Failed',
      value: stats.documents_by_status.failed,
      tone: 'neutral' as const,
    },
  ]

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Total users"
          value={stats.total_users}
          icon={Users}
          description="Registered DocSpace accounts"
        />

        <MetricCard
          label="Documents"
          value={stats.total_documents}
          icon={FileText}
          description="Documents stored in the library"
        />

        <MetricCard
          label="Workspaces"
          value={stats.total_workspaces}
          icon={Workflow}
          description="Existing document workspaces"
        />

        <MetricCard
          label="Conversations"
          value={stats.total_conversations}
          icon={Activity}
          description={`${formatNumber(stats.total_messages)} messages in total`}
        />
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <SectionHeading
          title="Document processing"
          description="Current document counts grouped by backend processing status."
        />

        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {statuses.map((status) => (
            <div
              key={status.label}
              className="rounded-lg border border-slate-200 p-4"
            >
              <Badge tone={status.tone}>{status.label}</Badge>
              <p className="mt-3 text-xl font-semibold text-slate-900">
                {formatNumber(status.value)}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <SectionHeading
          title="Recent activity"
          description="Recent events derived from existing database records."
          action={
            <Button variant="secondary" size="sm" onClick={onOpenActivity}>
              View all activity
            </Button>
          }
        />

        <div className="mt-4">
          {activity.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              No recent activity was returned by the backend.
            </p>
          ) : (
            <ActivityList items={activity.slice(0, 6)} />
          )}
        </div>
      </section>
    </div>
  )
}

// ------------------------------------------------------------
// Activity tab
// ------------------------------------------------------------

function ActivityList({ items }: { items: AdminActivityItem[] }) {
  return (
    <div className="divide-y divide-slate-100">
      {items.map((item, index) => (
        <div
          key={`${item.resource_id}-${item.event_type}-${index}`}
          className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={eventTone(item.event_type)}>
                {eventLabel(item.event_type)}
              </Badge>

              {item.user_name && (
                <span className="text-xs text-slate-500">
                  by {item.user_name}
                </span>
              )}
            </div>

            <p className="mt-1.5 text-sm text-slate-800">
              {item.description}
            </p>
          </div>

          <time
            dateTime={item.timestamp}
            className="shrink-0 text-xs text-slate-400"
          >
            {formatDate(item.timestamp)}
          </time>
        </div>
      ))}
    </div>
  )
}

function ActivityTab({
  items,
  isLoading,
}: {
  items: AdminActivityItem[]
  isLoading: boolean
}) {
  if (isLoading) {
    return <LoadingPanel label="Loading recent activity..." />
  }

  if (items.length === 0) {
    return (
      <EmptyState
        title="No activity found"
        description="The backend has not returned any recent activity records."
      />
    )
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5">
      <SectionHeading
        title="Recent activity"
        description="Events returned by the administrative activity endpoint."
      />

      <div className="mt-5">
        <ActivityList items={items} />
      </div>
    </section>
  )
}

// ------------------------------------------------------------
// User management tab
// ------------------------------------------------------------

function UsersTab({
  users,
  roles,
  currentUserId,
  isLoading,
  search,
  onSearchChange,
  onRoleChange,
}: {
  users: AdminUser[]
  roles: AdminRole[]
  currentUserId: string | undefined
  isLoading: boolean
  search: string
  onSearchChange: (value: string) => void
  onRoleChange: (user: AdminUser, roleId: string) => Promise<void>
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5">
      <SectionHeading
        title="User Management"
        description="Search registered users and assign an existing role."
      />

      <div className="relative mt-5 max-w-md">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />

        <input
          type="search"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search by name or email..."
          aria-label="Search users by name or email"
          className="h-10 w-full rounded-lg border border-slate-200 bg-white pr-3 pl-9 text-sm outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
        />
      </div>

      {isLoading ? (
        <div className="mt-5">
          <LoadingPanel label="Loading users..." />
        </div>
      ) : users.length === 0 ? (
        <div className="mt-5">
          <EmptyState
            title="No users found"
            description="Try another search term or clear the search field."
          />
        </div>
      ) : (
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="px-3 py-3 font-medium">User</th>
                <th className="px-3 py-3 font-medium">Current role</th>
                <th className="px-3 py-3 font-medium">Joined</th>
                <th className="px-3 py-3 font-medium">Change role</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {users.map((user) => {
                const isCurrentUser = user.id === currentUserId

                return (
                  <tr key={user.id}>
                    <td className="px-3 py-3">
                      <p className="text-sm font-medium text-slate-900">
                        {user.name}
                        {isCurrentUser && (
                          <span className="ml-2 text-xs font-normal text-slate-400">
                            You
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {user.email}
                      </p>
                    </td>

                    <td className="px-3 py-3">
                      <Badge tone={roleTone(user.role)}>
                        {user.role}
                      </Badge>
                    </td>

                    <td className="px-3 py-3 text-xs text-slate-500">
                      {formatDate(user.created_at)}
                    </td>

                    <td className="px-3 py-3">
                      <select
                        value={user.role_id}
                        disabled={isCurrentUser}
                        aria-label={`Change role for ${user.name}`}
                        onChange={(event) => {
                          void onRoleChange(user, event.target.value)
                        }}
                        className="h-9 min-w-36 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
                      >
                        {roles.map((role) => (
                          <option key={role.id} value={role.id}>
                            {role.name}
                          </option>
                        ))}
                      </select>

                      {isCurrentUser && (
                        <p className="mt-1 text-[11px] text-slate-400">
                          You cannot change your own role.
                        </p>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

// ------------------------------------------------------------
// Roles and permissions tab
// ------------------------------------------------------------

function RolesTab({
  roles,
  permissions,
  selectedRoleId,
  selectedPermissionIds,
  isLoading,
  isSaving,
  hasChanges,
  onSelectRole,
  onTogglePermission,
  onSave,
}: {
  roles: AdminRole[]
  permissions: AdminPermission[]
  selectedRoleId: string
  selectedPermissionIds: string[]
  isLoading: boolean
  isSaving: boolean
  hasChanges: boolean
  onSelectRole: (roleId: string) => void
  onTogglePermission: (permissionId: string) => void
  onSave: () => Promise<void>
}) {
  const groupedPermissions = useMemo(() => {
    const groups = new Map<string, AdminPermission[]>()

    permissions.forEach((permission) => {
      const groupName = permission.code.split('.')[0] || 'other'
      const existing = groups.get(groupName) ?? []

      existing.push(permission)
      groups.set(groupName, existing)
    })

    return Array.from(groups.entries()).sort(([a], [b]) =>
      a.localeCompare(b),
    )
  }, [permissions])

  const selectedRole = roles.find((role) => role.id === selectedRoleId)

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[280px_minmax(0,1fr)]">
      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <SectionHeading
          title="Existing roles"
          description="Select a role to inspect its permissions."
        />

        <div className="mt-4 space-y-2">
          {roles.map((role) => (
            <button
              key={role.id}
              type="button"
              onClick={() => onSelectRole(role.id)}
              className={`w-full rounded-lg border px-3 py-3 text-left transition ${
                selectedRoleId === role.id
                  ? 'border-indigo-200 bg-indigo-50'
                  : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium capitalize text-slate-900">
                  {role.name}
                </span>

                <Badge tone={roleTone(role.name)}>
                  {role.user_count} users
                </Badge>
              </div>

              {role.description && (
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  {role.description}
                </p>
              )}
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Permissions
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {selectedRole
                ? `Manage the permissions assigned to the ${selectedRole.name} role.`
                : 'Select a role to view its permissions.'}
            </p>
          </div>

          <Button
            size="sm"
            onClick={() => void onSave()}
            disabled={!hasChanges || isLoading || isSaving || !selectedRoleId}
            isLoading={isSaving}
          >
            Save permissions
          </Button>
        </div>

        {!selectedRoleId ? (
          <div className="mt-5">
            <EmptyState
              title="No role selected"
              description="Choose a role from the list to continue."
            />
          </div>
        ) : isLoading ? (
          <div className="mt-5">
            <LoadingPanel label="Loading role permissions..." />
          </div>
        ) : permissions.length === 0 ? (
          <div className="mt-5">
            <EmptyState
              title="No permissions returned"
              description="The backend did not return any registered permissions."
            />
          </div>
        ) : (
          <>
            <div className="mt-5 space-y-5">
              {groupedPermissions.map(([groupName, groupPermissions]) => (
                <div key={groupName}>
                  <h3 className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                    {groupName}
                  </h3>

                  <div className="grid gap-2 sm:grid-cols-2">
                    {groupPermissions.map((permission) => {
                      const checked = selectedPermissionIds.includes(
                        permission.id,
                      )

                      return (
                        <label
                          key={permission.id}
                          className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3 transition hover:bg-slate-50"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              onTogglePermission(permission.id)
                            }
                            className="mt-0.5 size-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                          />

                          <span className="min-w-0">
                            <span className="block text-sm font-medium text-slate-800">
                              {permission.name}
                            </span>

                            <span className="mt-0.5 block break-all font-mono text-[11px] text-slate-500">
                              {permission.code}
                            </span>

                            {permission.description && (
                              <span className="mt-1 block text-xs leading-relaxed text-slate-500">
                                {permission.description}
                              </span>
                            )}
                          </span>
                        </label>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <p className="text-xs text-slate-500">
                {selectedPermissionIds.length} of {permissions.length} permissions selected
                {hasChanges ? ' · Unsaved changes' : ''}
              </p>

              <Button
                size="sm"
                onClick={() => void onSave()}
                disabled={!hasChanges || isSaving}
                isLoading={isSaving}
              >
                Save permissions
              </Button>
            </div>
          </>
        )}
      </section>
    </div>
  )
}

// ------------------------------------------------------------
// Main Administration page
// ------------------------------------------------------------

export function AdminPage() {
  const { user } = useAuth()

  const [activeTab, setActiveTab] = useState<AdminTab>('overview')

  const [stats, setStats] = useState<AdminDashboardStats | null>(null)
  const [activity, setActivity] = useState<AdminActivityItem[]>([])
  const [users, setUsers] = useState<AdminUser[]>([])
  const [roles, setRoles] = useState<AdminRole[]>([])
  const [permissions, setPermissions] = useState<AdminPermission[]>([])

  const [selectedRoleId, setSelectedRoleId] = useState('')
  const [selectedPermissionIds, setSelectedPermissionIds] = useState<string[]>([])
  const [originalPermissionIds, setOriginalPermissionIds] = useState<string[]>([])

  const [search, setSearch] = useState('')

  const [isInitialLoading, setIsInitialLoading] = useState(true)
  const [isUsersLoading, setIsUsersLoading] = useState(false)
  const [isRolePermissionsLoading, setIsRolePermissionsLoading] = useState(false)
  const [isSavingPermissions, setIsSavingPermissions] = useState(false)

  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const hasPermissionChanges = useMemo(() => {
    if (selectedPermissionIds.length !== originalPermissionIds.length) {
      return true
    }

    return selectedPermissionIds.some(
      (permissionId) => !originalPermissionIds.includes(permissionId),
    )
  }, [selectedPermissionIds, originalPermissionIds])

  // Load dashboard, roles, permissions and activity from the backend.
  const loadInitialData = useCallback(async () => {
    setIsInitialLoading(true)
    setError('')
    setNotice('')

    try {
      const [
        statsResponse,
        activityResponse,
        rolesResponse,
        permissionsResponse,
      ] = await Promise.all([
        getAdminStats(),
        getAdminActivity(20),
        getAdminRoles(),
        getAdminPermissions(),
      ])

      setStats(statsResponse)
      setActivity(activityResponse.items)
      setRoles(rolesResponse)
      setPermissions(permissionsResponse)

      setSelectedRoleId((current) => {
        if (current && rolesResponse.some((role) => role.id === current)) {
          return current
        }

        return rolesResponse[0]?.id ?? ''
      })
    } catch (loadError) {
      setError(getErrorMessage(loadError))
    } finally {
      setIsInitialLoading(false)
    }
  }, [])

  // Schedule the initial API load after the effect has completed.
// This avoids triggering synchronous state updates inside the effect.
useEffect(() => {
  const timeoutId = window.setTimeout(() => {
    void loadInitialData()
  }, 0)

  return () => {
    window.clearTimeout(timeoutId)
  }
}, [loadInitialData])

  // Load the current user's visible page of users.
  const loadUsers = useCallback(async () => {
    setIsUsersLoading(true)

    try {
      const response = await getAdminUsers(search, 1, 20)
      setUsers(response)
    } catch (loadError) {
      setError(getErrorMessage(loadError))
    } finally {
      setIsUsersLoading(false)
    }
  }, [search])

  useEffect(() => {
    if (activeTab !== 'users') {
      return
    }

    const timeoutId = window.setTimeout(() => {
      void loadUsers()
    }, 250)

    return () => window.clearTimeout(timeoutId)
  }, [activeTab, loadUsers])

  // Load permissions whenever the selected role changes.
  useEffect(() => {
    if (!selectedRoleId || activeTab !== 'roles') {
      return
    }

    let cancelled = false

    async function loadSelectedRolePermissions() {
      setIsRolePermissionsLoading(true)
      setError('')
      setNotice('')

      try {
        const response = await getRolePermissions(selectedRoleId)

        if (cancelled) return

        const permissionIds = response.permissions.map(
          (permission) => permission.id,
        )

        setSelectedPermissionIds(permissionIds)
        setOriginalPermissionIds(permissionIds)
      } catch (loadError) {
        if (!cancelled) {
          setError(getErrorMessage(loadError))
        }
      } finally {
        if (!cancelled) {
          setIsRolePermissionsLoading(false)
        }
      }
    }

    void loadSelectedRolePermissions()

    return () => {
      cancelled = true
    }
  }, [selectedRoleId, activeTab])

  // Change a user's role using the existing backend endpoint.
  async function handleUserRoleChange(
    targetUser: AdminUser,
    roleId: string,
  ): Promise<void> {
    if (targetUser.id === user?.id || roleId === targetUser.role_id) {
      return
    }

    const selectedRole = roles.find((role) => role.id === roleId)

    if (!selectedRole) {
      return
    }

    const confirmed = window.confirm(
      `Change ${targetUser.name}'s role to ${selectedRole.name}?`,
    )

    if (!confirmed) {
      return
    }

    setError('')
    setNotice('')

    try {
      const updatedUser = await updateAdminUserRole(targetUser.id, {
        role_id: roleId,
      })

      setUsers((current) =>
        current.map((item) =>
          item.id === updatedUser.id ? updatedUser : item,
        ),
      )

      // Refresh role counts because one user has moved between roles.
      const updatedRoles = await getAdminRoles()
      setRoles(updatedRoles)

      setNotice(`Updated ${updatedUser.name}'s role to ${updatedUser.role}.`)
    } catch (updateError) {
      setError(getErrorMessage(updateError))
      await loadUsers()
    }
  }

  // Toggle one permission in the unsaved selection.
  function handleTogglePermission(permissionId: string): void {
    setSelectedPermissionIds((current) =>
      current.includes(permissionId)
        ? current.filter((id) => id !== permissionId)
        : [...current, permissionId],
    )

    setNotice('')
  }

  // Save the complete permission assignment list.
  async function handleSavePermissions(): Promise<void> {
    if (!selectedRoleId || !hasPermissionChanges) {
      return
    }

    setIsSavingPermissions(true)
    setError('')
    setNotice('')

    try {
      const response = await updateRolePermissions(selectedRoleId, {
        permission_ids: selectedPermissionIds,
      })

      const savedIds = response.permissions.map(
        (permission) => permission.id,
      )

      setSelectedPermissionIds(savedIds)
      setOriginalPermissionIds(savedIds)

      setNotice(`Permissions saved for the ${response.role_name} role.`)
    } catch (saveError) {
      setError(getErrorMessage(saveError))
    } finally {
      setIsSavingPermissions(false)
    }
  }

  function handleTabChange(tab: AdminTab): void {
    setActiveTab(tab)
    setError('')
    setNotice('')
  }

  // Show a permission error clearly rather than presenting empty fake data.
  if (error.includes('users.manage permission')) {
    return (
      <div className="space-y-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Administration
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage users, roles, permissions, and activity.
          </p>
        </div>

        <ErrorBanner message={error} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Page heading and refresh action */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Shield className="size-5 text-indigo-600" />
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              Administration
            </h1>
          </div>

          <p className="mt-1 text-sm text-slate-500">
            Manage DocSpace users, role permissions, and system activity.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => void loadInitialData()}
          isLoading={isInitialLoading}
          leftIcon={<RefreshCw className="size-3.5" />}
        >
          Refresh
        </Button>
      </div>

      {error && <ErrorBanner message={error} />}

      {notice && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <CheckCircle2 className="size-4 shrink-0" />
          {notice}
        </div>
      )}

      {/* Administration navigation tabs */}
      <div className="overflow-x-auto border-b border-slate-200">
        <div className="flex min-w-max gap-5">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabChange(tab.id)}
              className={`border-b-2 px-1 pb-3 text-sm font-medium transition ${
                activeTab === tab.id
                  ? 'border-indigo-600 text-indigo-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {isInitialLoading ? (
        <LoadingPanel label="Loading Administration data..." />
      ) : (
        <>
          {activeTab === 'overview' && (
            <OverviewTab
              stats={stats}
              activity={activity}
              onOpenActivity={() => handleTabChange('activity')}
            />
          )}

          {activeTab === 'users' && (
            <UsersTab
              users={users}
              roles={roles}
              currentUserId={user?.id}
              isLoading={isUsersLoading}
              search={search}
              onSearchChange={setSearch}
              onRoleChange={handleUserRoleChange}
            />
          )}

          {activeTab === 'roles' && (
            <RolesTab
              roles={roles}
              permissions={permissions}
              selectedRoleId={selectedRoleId}
              selectedPermissionIds={selectedPermissionIds}
              isLoading={isRolePermissionsLoading}
              isSaving={isSavingPermissions}
              hasChanges={hasPermissionChanges}
              onSelectRole={(roleId) => {
                setSelectedRoleId(roleId)
                setError('')
                setNotice('')
              }}
              onTogglePermission={handleTogglePermission}
              onSave={handleSavePermissions}
            />
          )}

          {activeTab === 'activity' && (
            <ActivityTab
              items={activity}
              isLoading={false}
            />
          )}
        </>
      )}

      <div className="flex items-center gap-2 text-xs text-slate-400">
        <Clock3 className="size-3.5" />
        <span>
          Administrative data is loaded from the DocSpace backend.
        </span>
      </div>
    </div>
  )
}

export default AdminPage
