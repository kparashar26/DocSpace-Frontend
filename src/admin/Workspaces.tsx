
import { useMemo, useState } from 'react'
import {
  Check,
  Files,
  FolderKanban,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
  Layers3,
  FileText,
  ArrowUpRight,
} from 'lucide-react'

import Button, { IconButton } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import EmptyState from '../components/ui/EmptyState'
import { TextField, SearchField } from '../components/ui/Form'
import { ConfirmDialog } from '../components/ui/Modal'
import Modal from '../components/ui/Modal'
import PageHeader from '../components/ui/PageHeader'
import Badge from '../components/ui/Badge'
import { useApp } from '../store/context'

interface Workspace {
  id: number
  name: string
  owner: string
  documents: number
}

const accents = [
  'bg-blue-500/10 text-blue-500',
  'bg-violet-500/10 text-violet-500',
  'bg-emerald-500/10 text-emerald-500',
  'bg-orange-500/10 text-orange-500',
  'bg-pink-500/10 text-pink-500',
  'bg-cyan-500/10 text-cyan-500',
]

export default function Workspaces() {
  const { toast } = useApp()

  const [workspaces, setWorkspaces] = useState<Workspace[]>([
    { id: 1, name: 'Website Redesign', owner: 'Admin', documents: 12 },
    { id: 2, name: 'Marketing Team', owner: 'Admin', documents: 8 },
    { id: 3, name: 'Product Research', owner: 'Admin', documents: 5 },
  ])

  const [search, setSearch] = useState('')
  const [createOpen, setCreateOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const [createError, setCreateError] = useState('')

  const [editingId, setEditingId] = useState<number | null>(null)
  const [editingName, setEditingName] = useState('')
  const [renameError, setRenameError] = useState('')

  const [toDelete, setToDelete] = useState<Workspace | null>(null)

  const totalDocuments = workspaces.reduce(
    (total, workspace) => total + workspace.documents,
    0,
  )

  const averageDocuments = workspaces.length
    ? Math.round(totalDocuments / workspaces.length)
    : 0

  const filteredWorkspaces = useMemo(
    () =>
      workspaces.filter((workspace) =>
        `${workspace.name} ${workspace.owner}`
          .toLowerCase()
          .includes(search.toLowerCase().trim()),
      ),
    [workspaces, search],
  )

  const nameTaken = (name: string, exceptId?: number) =>
    workspaces.some(
      (workspace) =>
        workspace.id !== exceptId &&
        workspace.name.toLowerCase() === name.toLowerCase(),
    )

  const create = () => {
    const name = newName.trim()

    if (!name) {
      setCreateError('Please enter a workspace name.')
      return
    }

    if (nameTaken(name)) {
      setCreateError('A workspace with this name already exists.')
      return
    }

    setWorkspaces((current) => [
      ...current,
      {
        id: Date.now(),
        name,
        owner: 'Admin',
        documents: 0,
      },
    ])

    setNewName('')
    setCreateError('')
    setCreateOpen(false)
    toast('Workspace created successfully')
  }

  const startEditing = (workspace: Workspace) => {
    setEditingId(workspace.id)
    setEditingName(workspace.name)
    setRenameError('')
  }

  const saveRename = (id: number) => {
    const name = editingName.trim()

    if (!name) {
      setRenameError('Workspace name cannot be empty.')
      return
    }

    if (nameTaken(name, id)) {
      setRenameError('A workspace with this name already exists.')
      return
    }

    setWorkspaces((current) =>
      current.map((workspace) =>
        workspace.id === id ? { ...workspace, name } : workspace,
      ),
    )

    setEditingId(null)
    setRenameError('')
    toast('Workspace renamed successfully')
  }

  const deleteWorkspace = () => {
    if (!toDelete) return

    setWorkspaces((current) =>
      current.filter((workspace) => workspace.id !== toDelete.id),
    )

    toast('Workspace deleted successfully')
    setToDelete(null)
  }

  return (
    <div className="space-y-7">
      {/* Header */}
      <PageHeader
        title="Workspaces"
        description="Manage your organization's workspaces, documents and teams."
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus size={17} aria-hidden />
            Create workspace
          </Button>
        }
      />

      {/* Compact overview cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3 shadow-sm">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 text-blue-500">
            <Layers3 size={18} />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted">
              Total workspaces
            </p>
            <p className="mt-0.5 text-xl font-semibold leading-tight text-fg">
              {workspaces.length}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3 shadow-sm">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-500/10 text-violet-500">
            <Files size={18} />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted">
              Total documents
            </p>
            <p className="mt-0.5 text-xl font-semibold leading-tight text-fg">
              {totalDocuments}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3 shadow-sm">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-500">
            <FileText size={18} />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted">
              Average documents
            </p>
            <p className="mt-0.5 text-xl font-semibold leading-tight text-fg">
              {averageDocuments}
            </p>
          </div>
        </div>
      </div>

      {/* Workspace listing */}
      <section className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold text-fg">
                All workspaces
              </h2>
              <Badge tone="primary">{workspaces.length}</Badge>
            </div>
            <p className="mt-1 text-sm text-muted">
              Browse and manage your available workspaces.
            </p>
          </div>

          <SearchField
            label="Search workspaces"
            placeholder="Search workspaces..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="w-full sm:max-w-xs"
          />
        </div>

        {filteredWorkspaces.length === 0 ? (
          <Card>
            {workspaces.length === 0 ? (
              <EmptyState
                icon={FolderKanban}
                title="No workspaces yet"
                description="Create your first workspace to organize your documents and teams."
                action={
                  <Button onClick={() => setCreateOpen(true)}>
                    <Plus size={16} />
                    Create workspace
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={Search}
                title="No matching workspaces"
                description="Try searching with a different workspace name."
                action={
                  <Button
                    variant="secondary"
                    onClick={() => setSearch('')}
                  >
                    Clear search
                  </Button>
                }
              />
            )}
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredWorkspaces.map((workspace, index) => (
              <Card
                key={workspace.id}
                className="group overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg"
              >
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-xl ${
                        accents[index % accents.length]
                      }`}
                    >
                      <FolderKanban size={24} aria-hidden />
                    </div>

                    <div className="flex items-center gap-1">
                      <IconButton
                        aria-label={`Rename ${workspace.name}`}
                        tone="primary"
                        onClick={() => startEditing(workspace)}
                      >
                        <Pencil size={16} />
                      </IconButton>

                      <IconButton
                        aria-label={`Delete ${workspace.name}`}
                        tone="danger"
                        onClick={() => setToDelete(workspace)}
                      >
                        <Trash2 size={16} />
                      </IconButton>
                    </div>
                  </div>

                  {editingId === workspace.id ? (
                    <div className="mt-5 space-y-2">
                      <div className="flex items-center gap-2">
                        <input
                          autoFocus
                          aria-label="Workspace name"
                          value={editingName}
                          onChange={(event) => {
                            setEditingName(event.target.value)
                            setRenameError('')
                          }}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter') saveRename(workspace.id)
                            if (event.key === 'Escape') setEditingId(null)
                          }}
                          className="min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-primary"
                        />

                        <IconButton
                          aria-label="Save workspace name"
                          tone="primary"
                          onClick={() => saveRename(workspace.id)}
                        >
                          <Check size={17} />
                        </IconButton>

                        <IconButton
                          aria-label="Cancel renaming"
                          onClick={() => setEditingId(null)}
                        >
                          <X size={17} />
                        </IconButton>
                      </div>

                      {renameError && (
                        <p role="alert" className="text-xs text-danger-soft-fg">
                          {renameError}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="mt-5">
                      <h3 className="truncate text-lg font-semibold text-fg">
                        {workspace.name}
                      </h3>
                      <p className="mt-1 text-sm text-muted">
                        Managed workspace
                      </p>
                    </div>
                  )}

                  <div className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-4">
                    <div>
                      <p className="text-xs text-muted">Owner</p>
                      <p className="mt-1 text-sm font-medium text-fg">
                        {workspace.owner}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-muted">Documents</p>
                      <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-fg">
                        <Files size={15} className="text-muted" />
                        {workspace.documents}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-line bg-surface-2/50 px-5 py-3">
                  <span className="text-xs text-muted">
                    Workspace #{workspace.id}
                  </span>
                  <span className="flex items-center gap-1 text-xs font-medium text-primary">
                    Workspace details
                    <ArrowUpRight size={14} />
                  </span>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Create workspace modal */}
      <Modal
        open={createOpen}
        title="Create workspace"
        description="Create a new workspace for organizing your team's documents."
        onClose={() => {
          setCreateOpen(false)
          setCreateError('')
          setNewName('')
        }}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => {
                setCreateOpen(false)
                setCreateError('')
                setNewName('')
              }}
            >
              Cancel
            </Button>

            <Button onClick={create} disabled={!newName.trim()}>
              <Plus size={16} />
              Create workspace
            </Button>
          </>
        }
      >
        <form
          onSubmit={(event) => {
            event.preventDefault()
            create()
          }}
          className="space-y-4"
        >
          <TextField
            label="Workspace name"
            placeholder="e.g. Engineering Team"
            value={newName}
            onChange={(event) => {
              setNewName(event.target.value)
              setCreateError('')
            }}
            error={createError}
            autoComplete="off"
          />

          <div className="rounded-lg bg-primary-soft p-3">
            <p className="text-xs leading-relaxed text-primary-soft-fg">
              Give your workspace a clear name so your organization can
              easily identify and manage it.
            </p>
          </div>
        </form>
      </Modal>

      {/* Delete confirmation */}
      <ConfirmDialog
        open={toDelete !== null}
        title="Delete workspace?"
        message={`Are you sure you want to delete "${toDelete?.name ?? ''}"? This action cannot be undone.`}
        confirmLabel="Delete workspace"
        danger
        onCancel={() => setToDelete(null)}
        onConfirm={deleteWorkspace}
      />

      <p className="text-xs text-muted">
        Demo data only. Workspace changes reset when the page reloads.
      </p>
    </div>
  )
}
