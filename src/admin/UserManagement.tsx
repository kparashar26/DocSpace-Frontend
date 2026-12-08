import { useState } from 'react'
import type { FormEvent } from 'react'
import { Pencil, Plus, Power, ShieldCheck, Trash2, UserX, Users } from 'lucide-react'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import { Card, StatCard } from '../components/ui/Card'
import EmptyState from '../components/ui/EmptyState'
import { SearchField, SelectField, TextField } from '../components/ui/Form'
import Modal, { ConfirmDialog } from '../components/ui/Modal'
import PageHeader from '../components/ui/PageHeader'
import { useApp } from '../store/context'

type UserRole = 'Admin' | 'Editor' | 'Viewer'
type UserStatus = 'Active' | 'Inactive'

interface User {
  id: number
  name: string
  email: string
  role: UserRole
  status: UserStatus
}

const initialUsers: User[] = [
  { id: 1, name: 'Tarun Chuphal', email: 'tarun@example.com', role: 'Admin', status: 'Active' },
  {
    id: 2,
    name: 'Krishna Parashar',
    email: 'krishna@example.com',
    role: 'Editor',
    status: 'Active',
  },
  {
    id: 3,
    name: 'Harshita Chandila',
    email: 'harshita@example.com',
    role: 'Viewer',
    status: 'Inactive',
  },
  {
    id: 4,
    name: 'Chester Malhotra',
    email: 'chester@example.com',
    role: 'Editor',
    status: 'Active',
  },
]

const ROLES: UserRole[] = ['Admin', 'Editor', 'Viewer']
const emptyForm = { name: '', email: '', role: 'Viewer' as UserRole }

export default function UserManagement() {
  const { toast } = useApp()
  const [users, setUsers] = useState<User[]>(initialUsers)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<User | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [formError, setFormError] = useState('')
  const [toDelete, setToDelete] = useState<User | null>(null)

  const active = users.filter((u) => u.status === 'Active').length
  const needle = search.trim().toLowerCase()
  const filtered = users.filter(
    (u) =>
      (u.name.toLowerCase().includes(needle) || u.email.toLowerCase().includes(needle)) &&
      (roleFilter === 'All' || u.role === roleFilter) &&
      (statusFilter === 'All' || u.status === statusFilter),
  )

  const openAdd = () => {
    setEditing(null)
    setForm(emptyForm)
    setFormError('')
    setFormOpen(true)
  }
  const openEdit = (u: User) => {
    setEditing(u)
    setForm({ name: u.name, email: u.email, role: u.role })
    setFormError('')
    setFormOpen(true)
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const name = form.name.trim()
    const email = form.email.trim().toLowerCase()
    if (!name) return setFormError('Name is required.')
    if (!/^\S+@\S+\.\S+$/.test(email)) return setFormError('Enter a valid email address.')
    if (users.some((u) => u.email.toLowerCase() === email && u.id !== editing?.id))
      return setFormError('A user with this email already exists.')

    if (editing) {
      setUsers((cur) =>
        cur.map((u) => (u.id === editing.id ? { ...u, name, email, role: form.role } : u)),
      )
      toast('User updated')
    } else {
      setUsers((cur) => [
        ...cur,
        { id: Date.now(), name, email, role: form.role, status: 'Active' },
      ])
      toast('User created')
    }
    setFormOpen(false)
  }

  const toggleStatus = (id: number) =>
    setUsers((cur) =>
      cur.map((u) =>
        u.id === id ? { ...u, status: u.status === 'Active' ? 'Inactive' : 'Active' } : u,
      ),
    )

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Management"
        description="Manage registered DocSpace users."
        actions={
          <Button onClick={openAdd}>
            <Plus size={17} aria-hidden /> Add user
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <StatCard title="Total users" value={String(users.length)} icon={Users} />
        <StatCard title="Active users" value={String(active)} icon={ShieldCheck} />
        <StatCard title="Inactive users" value={String(users.length - active)} icon={UserX} />
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row">
          <SearchField
            label="Search users"
            placeholder="Search by name or email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1"
          />
          <SelectField
            label="Role"
            hideLabel
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="sm:w-40"
          >
            <option value="All">All roles</option>
            {ROLES.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </SelectField>
          <SelectField
            label="Status"
            hideLabel
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="sm:w-40"
          >
            <option value="All">All statuses</option>
            <option>Active</option>
            <option>Inactive</option>
          </SelectField>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No users found"
            description="Try a different search or filter."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Users</caption>
              <thead className="bg-surface-2 text-xs tracking-wide text-muted uppercase">
                <tr>
                  <th scope="col" className="px-5 py-3 font-medium">
                    User
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Role
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Status
                  </th>
                  <th scope="col" className="px-5 py-3 text-right font-medium">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((u) => (
                  <tr key={u.id} className="hover:bg-surface-2">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-fg">{u.name}</p>
                      <p className="mt-0.5 text-xs text-muted">{u.email}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge
                        tone={
                          u.role === 'Admin'
                            ? 'primary'
                            : u.role === 'Editor'
                              ? 'warning'
                              : 'neutral'
                        }
                      >
                        {u.role}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge tone={u.status === 'Active' ? 'success' : 'danger'}>{u.status}</Badge>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-end gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => openEdit(u)}
                          aria-label={`Edit ${u.name}`}
                        >
                          <Pencil size={14} aria-hidden /> Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="min-w-[7.5rem]"
                          onClick={() => toggleStatus(u.id)}
                          aria-label={`${u.status === 'Active' ? 'Deactivate' : 'Activate'} ${u.name}`}
                        >
                          <Power size={14} aria-hidden />{' '}
                          {u.status === 'Active' ? 'Deactivate' : 'Activate'}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="hover:!bg-danger-soft hover:!text-danger-soft-fg"
                          onClick={() => setToDelete(u)}
                          aria-label={`Delete ${u.name}`}
                        >
                          <Trash2 size={14} aria-hidden /> Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <p className="text-xs text-muted">
        Demo mode: changes are kept in memory and reset when the page reloads.
      </p>

      <Modal
        open={formOpen}
        title={editing ? 'Edit user' : 'Add new user'}
        description={editing ? 'Update user details.' : 'Enter the details of the new user.'}
        onClose={() => setFormOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="user-form">
              {editing ? 'Save changes' : 'Create user'}
            </Button>
          </>
        }
      >
        <form id="user-form" onSubmit={submit} noValidate className="space-y-4">
          <TextField
            label="Full name"
            placeholder="Enter full name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <TextField
            label="Email address"
            type="email"
            placeholder="Enter email address"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          <SelectField
            label="Role"
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })}
          >
            {ROLES.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </SelectField>
          {formError && (
            <p role="alert" className="text-sm text-danger-soft-fg">
              {formError}
            </p>
          )}
        </form>
      </Modal>

      <ConfirmDialog
        open={toDelete !== null}
        title="Delete user?"
        message={`${toDelete?.name ?? 'This user'} will be permanently removed.`}
        confirmLabel="Delete"
        danger
        onCancel={() => setToDelete(null)}
        onConfirm={() => {
          if (toDelete) {
            setUsers((cur) => cur.filter((u) => u.id !== toDelete.id))
            toast('User deleted')
          }
          setToDelete(null)
        }}
      />
    </div>
  )
}
