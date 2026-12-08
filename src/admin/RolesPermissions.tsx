import { useState } from 'react'
import { Save, ShieldCheck } from 'lucide-react'
import Button from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import PageHeader from '../components/ui/PageHeader'
import { useApp } from '../store/context'

type Role = 'admin' | 'editor' | 'viewer'
type PermissionKey =
  | 'viewDocuments'
  | 'uploadDocuments'
  | 'downloadDocuments'
  | 'deleteDocuments'
  | 'useAIChat'
  | 'manageUsers'
  | 'manageRoles'
  | 'manageWorkspaces'

type Permissions = Record<Role, Record<PermissionKey, boolean>>

const ROLES: Role[] = ['admin', 'editor', 'viewer']

const permissionList: { key: PermissionKey; label: string; description: string }[] = [
  { key: 'viewDocuments', label: 'View documents', description: 'Access and read documents' },
  { key: 'uploadDocuments', label: 'Upload documents', description: 'Add new documents' },
  {
    key: 'downloadDocuments',
    label: 'Download documents',
    description: 'Download available files',
  },
  { key: 'deleteDocuments', label: 'Delete documents', description: 'Remove documents' },
  { key: 'useAIChat', label: 'Use AI chat', description: 'Interact with the AI assistant' },
  { key: 'manageUsers', label: 'Manage users', description: 'Add, edit, or remove users' },
  { key: 'manageRoles', label: 'Manage roles', description: 'Change roles and permissions' },
  {
    key: 'manageWorkspaces',
    label: 'Manage workspaces',
    description: 'Create and manage workspaces',
  },
]

const all = (v: boolean): Record<PermissionKey, boolean> => ({
  viewDocuments: v,
  uploadDocuments: v,
  downloadDocuments: v,
  deleteDocuments: v,
  useAIChat: v,
  manageUsers: v,
  manageRoles: v,
  manageWorkspaces: v,
})

const initialPermissions: Permissions = {
  admin: all(true),
  editor: {
    ...all(true),
    manageUsers: false,
    manageRoles: false,
    manageWorkspaces: false,
  },
  viewer: {
    ...all(false),
    viewDocuments: true,
    downloadDocuments: true,
    useAIChat: true,
  },
}

export default function RolesPermissions() {
  const { toast } = useApp()
  const [permissions, setPermissions] = useState<Permissions>(initialPermissions)
  const [dirty, setDirty] = useState(false)

  const toggle = (role: Role, key: PermissionKey) => {
    if (role === 'admin') return
    setPermissions((cur) => ({ ...cur, [role]: { ...cur[role], [key]: !cur[role][key] } }))
    setDirty(true)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Roles & Permissions"
        description="Control what each role can access and manage."
      />

      <div className="flex items-center gap-4 rounded-xl border border-primary/20 bg-primary-soft p-5">
        <div className="rounded-lg bg-primary p-3 text-primary-fg">
          <ShieldCheck size={22} aria-hidden />
        </div>
        <div>
          <h2 className="font-semibold text-fg">Role-based access control</h2>
          <p className="text-sm text-muted">Enable or disable permissions for each role.</p>
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Permission matrix</caption>
            <thead className="bg-surface-2 text-xs tracking-wide text-muted uppercase">
              <tr>
                <th scope="col" className="px-5 py-3 font-medium">
                  Permission
                </th>
                {ROLES.map((r) => (
                  <th key={r} scope="col" className="px-5 py-3 text-center font-medium capitalize">
                    {r}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {permissionList.map((p) => (
                <tr key={p.key} className="hover:bg-surface-2">
                  <th scope="row" className="px-5 py-3.5 text-left font-normal">
                    <p className="font-medium text-fg">{p.label}</p>
                    <p className="mt-0.5 text-xs text-muted">{p.description}</p>
                  </th>
                  {ROLES.map((role) => (
                    <td key={role} className="px-5 py-3.5 text-center">
                      <input
                        type="checkbox"
                        aria-label={`${p.label} for ${role}`}
                        checked={permissions[role][p.key]}
                        disabled={role === 'admin'}
                        onChange={() => toggle(role, p.key)}
                        className="h-4 w-4 cursor-pointer accent-[var(--primary)] disabled:cursor-not-allowed"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-3 border-t border-line p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted">
            Admin permissions are fixed and cannot be disabled here.
          </p>
          <Button
            disabled={!dirty}
            onClick={() => {
              setDirty(false)
              toast('Permissions saved')
            }}
          >
            <Save size={16} aria-hidden /> Save changes
          </Button>
        </div>
      </Card>

      <p className="text-xs text-muted">
        Frontend preview only. These changes are not yet saved to a backend.
      </p>
    </div>
  )
}
