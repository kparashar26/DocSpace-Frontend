
import { useEffect, useState, type FormEvent } from 'react'
import {
  FolderKanban,
  Plus,
  RefreshCw,
  Pencil,
  Trash2,
  X,
  Check,
} from 'lucide-react'
import {
  createWorkspace,
  deleteWorkspace,
  getWorkspaces,
  updateWorkspace,
} from '../api/workspaces'
import type { Workspace } from '../types/workspace'

// Convert API errors into readable messages for the user.
function getErrorMessage(error: unknown): string {
  if (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof error.message === 'string'
  ) {
    return error.message
  }

  return 'Something went wrong. Please try again.'
}

// Format the workspace creation date.
function formatDate(value: string): string {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'Unknown'
  }

  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function WorkspacesPage() {
  // Workspaces returned by the backend.
  const [workspaces, setWorkspaces] = useState<Workspace[]>([])

  // Initial loading is true so the first page render shows a loader.
  const [isLoading, setIsLoading] = useState(true)

  // State for creating a workspace.
  const [isCreating, setIsCreating] = useState(false)
  const [creating, setCreating] = useState(false)
  const [newName, setNewName] = useState('')

  // State for renaming a workspace.
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingName, setEditingName] = useState('')
  const [savingId, setSavingId] = useState<string | null>(null)

  // State for deleting a workspace.
  const [deletingId, setDeletingId] = useState<string | null>(null)

  // User feedback messages.
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  // Fetch the real workspace list from the backend.
  //
  // Important: this function does not set loading or clear errors
  // synchronously at its start. That avoids the React
  // set-state-in-effect lint error when called from useEffect.
  async function loadWorkspaces() {
    try {
      const result = await getWorkspaces()
      setWorkspaces(result)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setIsLoading(false)
    }
  }

  // Load workspaces when the page first opens.
  useEffect(() => {
    void loadWorkspaces()
  }, [])

  // Refresh is a user action, so its loading state can be updated here.
  function handleRefresh() {
    setIsLoading(true)
    setError(null)
    setSuccess(null)
    void loadWorkspaces()
  }

  // Create a workspace through the existing backend API.
  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const name = newName.trim()

    if (!name) {
      setError('Please enter a workspace name.')
      return
    }

    setCreating(true)
    setError(null)
    setSuccess(null)

    try {
      await createWorkspace({ name })

      setNewName('')
      setIsCreating(false)
      setSuccess('Workspace created successfully.')

      // Reload the list so the newly created workspace appears.
      await loadWorkspaces()
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setCreating(false)
    }
  }

  // Prepare the selected workspace for editing.
  function startEditing(workspace: Workspace) {
    setEditingId(workspace.id)
    setEditingName(workspace.name)
    setError(null)
    setSuccess(null)
  }

  // Cancel workspace editing without making an API request.
  function cancelEditing() {
    setEditingId(null)
    setEditingName('')
  }

  // Save a renamed workspace through the backend.
  async function handleRename(workspaceId: string) {
    const name = editingName.trim()

    if (!name) {
      setError('Workspace name cannot be empty.')
      return
    }

    setSavingId(workspaceId)
    setError(null)
    setSuccess(null)

    try {
      await updateWorkspace(workspaceId, { name })

      setEditingId(null)
      setEditingName('')
      setSuccess('Workspace renamed successfully.')

      // Reload the backend list to display the saved name.
      await loadWorkspaces()
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSavingId(null)
    }
  }

  // Delete a workspace after explicit user confirmation.
  async function handleDelete(workspace: Workspace) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${workspace.name}"? This action cannot be undone.`,
    )

    if (!confirmed) {
      return
    }

    setDeletingId(workspace.id)
    setError(null)
    setSuccess(null)

    try {
      await deleteWorkspace(workspace.id)

      setSuccess('Workspace deleted successfully.')

      // Reload the list after deletion.
      await loadWorkspaces()
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="space-y-6">
      {/* Page heading and primary actions. */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Workspaces
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Create and manage spaces for organizing your documents.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isLoading}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              className={`size-4 ${isLoading ? 'animate-spin' : ''}`}
            />
            Refresh
          </button>

          <button
            type="button"
            onClick={() => {
              setIsCreating((current) => !current)
              setError(null)
              setSuccess(null)
            }}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-medium text-white hover:bg-slate-700"
          >
            <Plus className="size-4" />
            New workspace
          </button>
        </div>
      </div>

      {/* Display API errors and successful actions. */}
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700"
        >
          {success}
        </div>
      )}

      {/* Workspace creation form. */}
      {isCreating && (
        <form
          onSubmit={handleCreate}
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-slate-900">
              Create a workspace
            </h3>

            <button
              type="button"
              onClick={() => {
                setIsCreating(false)
                setNewName('')
              }}
              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Close create form"
            >
              <X className="size-4" />
            </button>
          </div>

          <label
            htmlFor="workspace-name"
            className="mt-4 block text-sm font-medium text-slate-700"
          >
            Workspace name
          </label>

          <div className="mt-2 flex flex-col gap-3 sm:flex-row">
            <input
              id="workspace-name"
              type="text"
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              placeholder="Enter workspace name"
              maxLength={120}
              required
              autoFocus
              className="h-10 min-w-0 flex-1 rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
            />

            <button
              type="submit"
              disabled={creating || !newName.trim()}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-medium text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Check className="size-4" />
              {creating ? 'Creating...' : 'Create workspace'}
            </button>
          </div>
        </form>
      )}

      {/* Workspace list. */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h3 className="font-semibold text-slate-900">
              Your workspaces
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              {workspaces.length} workspace
              {workspaces.length === 1 ? '' : 's'}
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center gap-2 px-5 py-16 text-sm text-slate-500">
            <RefreshCw className="size-4 animate-spin" />
            Loading workspaces...
          </div>
        ) : workspaces.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
              <FolderKanban className="size-6" />
            </div>

            <h3 className="mt-4 text-sm font-semibold text-slate-900">
              No workspaces found
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Create your first workspace to organize your documents.
            </p>

            <button
              type="button"
              onClick={() => setIsCreating(true)}
              className="mt-4 inline-flex h-9 items-center gap-2 rounded-lg bg-slate-900 px-3.5 text-sm font-medium text-white hover:bg-slate-700"
            >
              <Plus className="size-4" />
              Create workspace
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {workspaces.map((workspace) => (
              <div
                key={workspace.id}
                className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                    <FolderKanban className="size-5" />
                  </div>

                  <div className="min-w-0 flex-1">
                    {editingId === workspace.id ? (
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <input
                          type="text"
                          value={editingName}
                          onChange={(event) =>
                            setEditingName(event.target.value)
                          }
                          maxLength={120}
                          autoFocus
                          aria-label="New workspace name"
                          className="h-9 min-w-0 rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
                        />

                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => void handleRename(workspace.id)}
                            disabled={savingId === workspace.id}
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-medium text-white hover:bg-slate-700 disabled:opacity-50"
                          >
                            <Check className="size-3.5" />
                            {savingId === workspace.id ? 'Saving...' : 'Save'}
                          </button>

                          <button
                            type="button"
                            onClick={cancelEditing}
                            disabled={savingId === workspace.id}
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50"
                          >
                            <X className="size-3.5" />
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {workspace.name}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Created {formatDate(workspace.created_at)}
                        </p>
                      </>
                    )}
                  </div>
                </div>

                {editingId !== workspace.id && (
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => startEditing(workspace)}
                      className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Pencil className="size-3.5" />
                      Rename
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleDelete(workspace)}
                      disabled={deletingId === workspace.id}
                      className="inline-flex h-9 items-center gap-2 rounded-lg border border-red-200 px-3 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      <Trash2 className="size-3.5" />
                      {deletingId === workspace.id ? 'Deleting...' : 'Delete'}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default WorkspacesPage
