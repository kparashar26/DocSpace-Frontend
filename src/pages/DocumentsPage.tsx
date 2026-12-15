
import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Info,
  Loader2,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react'

import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { DocumentViewer } from '../components/documents/DocumentViewer'

import {
  deleteDocument,
  downloadDocument,
  getDocument,
  getDocuments,
  getWorkspaces,
  uploadDocument,
} from '../api/documents'

import type { DocumentItem, DocumentStatus } from '../types/document'
import type { WorkspaceOption } from '../api/documents'

const PAGE_SIZE = 20
const MAX_FILE_SIZE = 25 * 1024 * 1024
const ALLOWED_EXTENSIONS = ['.pdf', '.docx', '.txt']

const STATUS_OPTIONS: Array<{
  value: DocumentStatus | ''
  label: string
}> = [
  { value: '', label: 'All statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'processing', label: 'Processing' },
  { value: 'ready', label: 'Ready' },
  { value: 'failed', label: 'Failed' },
]

// Convert API errors into readable messages.
function getErrorMessage(error: unknown): string {
  if (
    error &&
    typeof error === 'object' &&
    'detail' in error &&
    typeof error.detail === 'string'
  ) {
    return error.detail
  }

  if (error instanceof Error) {
    return error.message
  }

  return 'Something went wrong. Please try again.'
}

// Format file sizes for display.
function formatFileSize(bytes: number | null): string {
  if (bytes === null || !Number.isFinite(bytes)) return '—'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

// Format dates returned by the backend.
function formatDate(value: string): string {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return '—'

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

// Assign a visual style to each document processing status.
function getStatusTone(
  status: DocumentStatus,
): 'neutral' | 'info' | 'success' | 'danger' | 'warning' {
  switch (status) {
    case 'ready':
      return 'success'
    case 'processing':
      return 'info'
    case 'pending':
      return 'warning'
    case 'failed':
      return 'danger'
    default:
      return 'neutral'
  }
}

// Resolve the workspace name from its ID.
function getWorkspaceName(
  workspaceId: string | null,
  workspaces: WorkspaceOption[],
): string {
  if (!workspaceId) return 'Unassigned'

  return (
    workspaces.find((workspace) => workspace.id === workspaceId)?.name ??
    'Workspace unavailable'
  )
}

export function DocumentsPage() {
  // Data loaded from the backend.
  const [documents, setDocuments] = useState<DocumentItem[]>([])
  const [workspaces, setWorkspaces] = useState<WorkspaceOption[]>([])

  // Search and filter state.
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<DocumentStatus | ''>('')
  const [workspaceId, setWorkspaceId] = useState('')

  // Pagination state.
  const [page, setPage] = useState(1)
  const [hasNextPage, setHasNextPage] = useState(false)

  // Loading and action state.
  const [isLoading, setIsLoading] = useState(true)
  const [isUploading, setIsUploading] = useState(false)
  const [activeDocumentId, setActiveDocumentId] = useState<string | null>(null)

  // User feedback.
  const [pageError, setPageError] = useState('')
  const [uploadError, setUploadError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  // Upload form state.
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploadWorkspaceId, setUploadWorkspaceId] = useState('')
  const [fileInputKey, setFileInputKey] = useState(0)

  // Document details and preview state.
  const [details, setDetails] = useState<DocumentItem | null>(null)
  const [isLoadingDetails, setIsLoadingDetails] = useState(false)
  const [viewingDocument, setViewingDocument] = useState<DocumentItem | null>(null)

  // Prepare workspace dropdown options.
  const workspaceOptions = useMemo(
    () => workspaces.map((workspace) => ({
      id: workspace.id,
      name: workspace.name,
    })),
    [workspaces],
  )

  // Fetch the current document page using the selected filters.
  const loadDocuments = useCallback(async () => {
    setIsLoading(true)
    setPageError('')

    try {
      const result = await getDocuments({
        page,
        page_size: PAGE_SIZE,
        search: search || undefined,
        status: status || undefined,
        workspace_id: workspaceId || undefined,
      })

      setDocuments(result)
      setHasNextPage(result.length === PAGE_SIZE)
    } catch (error) {
      setPageError(getErrorMessage(error))
      setDocuments([])
      setHasNextPage(false)
    } finally {
      setIsLoading(false)
    }
  }, [page, search, status, workspaceId])

  // Load workspaces separately so a workspace failure does not
  // prevent the document library from being displayed.
  const loadWorkspaces = useCallback(async () => {
    try {
      const result = await getWorkspaces()
      setWorkspaces(result)
    } catch {
      setWorkspaces([])
    }
  }, [])

  // Schedule initial loading after the effect runs.
  // This avoids synchronous state updates inside useEffect.
  useEffect(() => {
    let cancelled = false

    const timer = window.setTimeout(() => {
      if (!cancelled) {
        void loadWorkspaces()
      }
    }, 0)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [loadWorkspaces])

  // Reload documents whenever the page or filters change.
  useEffect(() => {
    let cancelled = false

    const timer = window.setTimeout(() => {
      if (!cancelled) {
        void loadDocuments()
      }
    }, 0)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [loadDocuments])

  // Apply the search form.
  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPage(1)
    setSearch(searchInput.trim())
  }

  // Reset all filters.
  function clearFilters() {
    setSearchInput('')
    setSearch('')
    setStatus('')
    setWorkspaceId('')
    setPage(1)
  }

  // Validate file extension, size, and empty-file condition.
  function validateSelectedFile(file: File): string | null {
    const extension = `.${file.name.split('.').pop()?.toLowerCase() ?? ''}`

    if (!ALLOWED_EXTENSIONS.includes(extension)) {
      return 'Only PDF, DOCX, and TXT files are supported.'
    }

    if (file.size === 0) {
      return 'The selected file is empty.'
    }

    if (file.size > MAX_FILE_SIZE) {
      return 'The maximum upload size is 25 MB.'
    }

    return null
  }

  // Upload the selected document through the backend API.
  async function handleUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    setUploadError('')
    setSuccessMessage('')

    if (!selectedFile) {
      setUploadError('Please select a document to upload.')
      return
    }

    const validationError = validateSelectedFile(selectedFile)

    if (validationError) {
      setUploadError(validationError)
      return
    }

    setIsUploading(true)

    try {
      const result = await uploadDocument(
        selectedFile,
        uploadWorkspaceId || undefined,
      )

      setSuccessMessage(result.message || 'Document uploaded successfully.')

      // Reset the file input and upload form.
      setSelectedFile(null)
      setFileInputKey((current) => current + 1)
      setUploadWorkspaceId('')

      // Reset filters so the uploaded document is visible.
      setPage(1)
      setSearch('')
      setSearchInput('')
      setStatus('')
      setWorkspaceId('')
    } catch (error) {
      setUploadError(getErrorMessage(error))
    } finally {
      setIsUploading(false)
    }
  }

  // Download the original file from the backend.
  async function handleDownload(document: DocumentItem) {
    setPageError('')
    setSuccessMessage('')
    setActiveDocumentId(document.id)

    try {
      const result = await downloadDocument(document.id)
      const objectUrl = window.URL.createObjectURL(result.blob)
      const anchor = window.document.createElement('a')

      anchor.href = objectUrl
      anchor.download = result.filename || document.filename

      window.document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()

      // Revoke the temporary URL after the browser starts downloading.
      window.setTimeout(() => {
        window.URL.revokeObjectURL(objectUrl)
      }, 1000)
    } catch (error) {
      setPageError(getErrorMessage(error))
    } finally {
      setActiveDocumentId(null)
    }
  }

  // Open the actual document inside the DocSpace interface.
  function handleOpenDocument(document: DocumentItem) {
    setPageError('')
    setDetails(null)
    setViewingDocument(document)
  }

  // Fetch document metadata for the details dialog.
  async function handleViewDetails(documentId: string) {
    setIsLoadingDetails(true)
    setDetails(null)
    setPageError('')

    try {
      const result = await getDocument(documentId)
      setDetails(result)
    } catch (error) {
      setPageError(getErrorMessage(error))
    } finally {
      setIsLoadingDetails(false)
    }
  }

  // Delete a document after explicit confirmation.
  async function handleDelete(document: DocumentItem) {
    const confirmed = window.confirm(
      `Delete "${document.filename}"? This permanently removes the document and its indexed data.`,
    )

    if (!confirmed) return

    setPageError('')
    setSuccessMessage('')
    setActiveDocumentId(document.id)

    try {
      await deleteDocument(document.id)

      setSuccessMessage(`"${document.filename}" was deleted.`)

      if (details?.id === document.id) {
        setDetails(null)
      }

      if (viewingDocument?.id === document.id) {
        setViewingDocument(null)
      }

      await loadDocuments()
    } catch (error) {
      setPageError(getErrorMessage(error))
    } finally {
      setActiveDocumentId(null)
    }
  }

  const canGoPrevious = page > 1

  return (
    <div className="space-y-6">
      {/* Page heading and refresh action. */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Documents
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Upload, organize, search, preview, and manage your documents.
          </p>
        </div>

        <Button
          variant="secondary"
          onClick={() => void loadDocuments()}
          disabled={isLoading}
          leftIcon={<RefreshCw className="size-4" />}
        >
          Refresh
        </Button>
      </div>

      {pageError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{pageError}</span>
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"
        >
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Document upload section. */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center gap-2">
          <Upload className="size-4 text-indigo-600" />
          <h2 className="text-sm font-semibold text-slate-900">
            Upload document
          </h2>
        </div>

        <form onSubmit={handleUpload} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label
                htmlFor="document-file"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Select file
              </label>

              <input
                key={fileInputKey}
                id="document-file"
                type="file"
                accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                onChange={(event) => {
                  const file = event.target.files?.[0] ?? null
                  setSelectedFile(file)
                  setUploadError('')
                }}
                disabled={isUploading}
                className="block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-slate-700 hover:file:bg-slate-200 disabled:opacity-60"
              />

              <p className="mt-1.5 text-xs text-slate-500">
                PDF, DOCX, or TXT. Maximum size: 25 MB.
              </p>

              {selectedFile && (
                <p className="mt-1 text-xs text-slate-600">
                  {selectedFile.name} · {formatFileSize(selectedFile.size)}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="upload-workspace"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Workspace
              </label>

              <select
                id="upload-workspace"
                value={uploadWorkspaceId}
                onChange={(event) => setUploadWorkspaceId(event.target.value)}
                disabled={isUploading}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:opacity-60"
              >
                <option value="">No workspace</option>
                {workspaceOptions.map((workspace) => (
                  <option key={workspace.id} value={workspace.id}>
                    {workspace.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {uploadError && (
            <p role="alert" className="text-sm text-rose-600">
              {uploadError}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="submit"
              isLoading={isUploading}
              disabled={!selectedFile || isUploading}
              leftIcon={<Upload className="size-4" />}
            >
              {isUploading ? 'Uploading and processing...' : 'Upload document'}
            </Button>

            {isUploading && (
              <p className="text-xs text-slate-500">
                Processing may take a few minutes depending on document size.
              </p>
            )}
          </div>
        </form>
      </section>

      {/* Search and filter controls. */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center gap-2">
          <Search className="size-4 text-slate-500" />
          <h2 className="text-sm font-semibold text-slate-900">
            Search and filter
          </h2>
        </div>

        <form
          onSubmit={applyFilters}
          className="grid gap-3 md:grid-cols-[minmax(180px,1fr)_180px_200px_auto_auto]"
        >
          <input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search filename..."
            aria-label="Search documents by filename"
            className="h-10 min-w-0 rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          />

          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as DocumentStatus | '')
              setPage(1)
            }}
            aria-label="Filter by status"
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-indigo-500"
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <select
            value={workspaceId}
            onChange={(event) => {
              setWorkspaceId(event.target.value)
              setPage(1)
            }}
            aria-label="Filter by workspace"
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-indigo-500"
          >
            <option value="">All workspaces</option>
            {workspaceOptions.map((workspace) => (
              <option key={workspace.id} value={workspace.id}>
                {workspace.name}
              </option>
            ))}
          </select>

          <Button
            type="submit"
            size="md"
            leftIcon={<Search className="size-4" />}
          >
            Search
          </Button>

          <Button type="button" variant="secondary" onClick={clearFilters}>
            Clear
          </Button>
        </form>
      </section>

      {/* Documents returned by the backend. */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Document library
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Documents returned by the backend for this page.
            </p>
          </div>

          <Badge tone="neutral">
            {documents.length} {documents.length === 1 ? 'document' : 'documents'}
          </Badge>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center gap-2 px-5 py-16 text-sm text-slate-500">
            <Loader2 className="size-4 animate-spin" />
            Loading documents...
          </div>
        ) : documents.length === 0 ? (
          <div className="flex flex-col items-center px-5 py-16 text-center">
            <div className="flex size-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
              <FileText className="size-6" />
            </div>

            <h3 className="mt-3 text-sm font-semibold text-slate-900">
              No documents found
            </h3>

            <p className="mt-1 max-w-sm text-sm text-slate-500">
              There are no documents matching these filters. Upload a file or
              clear the filters to see your library.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3">Document</th>
                  <th className="px-4 py-3">Workspace</th>
                  <th className="px-4 py-3">Size</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Uploaded</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {documents.map((document) => {
                  const isBusy = activeDocumentId === document.id

                  return (
                    <tr key={document.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                            <FileText className="size-4" />
                          </div>

                          <div className="min-w-0">
                            <p
                              className="max-w-[280px] truncate font-medium text-slate-900"
                              title={document.filename}
                            >
                              {document.filename}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-500">
                              {document.mime_type}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-slate-600">
                        {getWorkspaceName(document.workspace_id, workspaces)}
                      </td>

                      <td className="px-4 py-3.5 text-slate-600 tabular-nums">
                        {formatFileSize(document.file_size_bytes)}
                      </td>

                      <td className="px-4 py-3.5">
                        <Badge tone={getStatusTone(document.status)}>
                          {document.status}
                        </Badge>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap text-slate-600">
                        {formatDate(document.created_at)}
                      </td>

                      <td className="px-5 py-3.5">
                        <div className="flex justify-end gap-1">
                          <button
                            type="button"
                            title="Open document"
                            aria-label={`Open ${document.filename}`}
                            disabled={isBusy}
                            onClick={() => handleOpenDocument(document)}
                            className="rounded-md p-2 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600 disabled:opacity-40"
                          >
                            <Eye className="size-4" />
                          </button>

                          <button
                            type="button"
                            title="View details"
                            aria-label={`View details for ${document.filename}`}
                            disabled={isBusy}
                            onClick={() => void handleViewDetails(document.id)}
                            className="rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40"
                          >
                            <Info className="size-4" />
                          </button>

                          <button
                            type="button"
                            title="Download document"
                            aria-label={`Download ${document.filename}`}
                            disabled={isBusy}
                            onClick={() => void handleDownload(document)}
                            className="rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 disabled:opacity-40"
                          >
                            {isBusy
                              ? <Loader2 className="size-4 animate-spin" />
                              : <Download className="size-4" />}
                          </button>

                          <button
                            type="button"
                            title="Delete document"
                            aria-label={`Delete ${document.filename}`}
                            disabled={isBusy}
                            onClick={() => void handleDelete(document)}
                            className="rounded-md p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination controls. */}
        <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3">
          <p className="text-xs text-slate-500">Page {page}</p>

          <div className="flex gap-2">
            <Button
              size="sm"
              variant="secondary"
              disabled={!canGoPrevious || isLoading}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              Previous
            </Button>

            <Button
              size="sm"
              variant="secondary"
              disabled={!hasNextPage || isLoading}
              onClick={() => setPage((current) => current + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </section>

      {/* Document metadata dialog. */}
      {(details || isLoadingDetails) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setDetails(null)
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="document-details-title"
            className="w-full max-w-lg rounded-xl bg-white p-5 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2
                id="document-details-title"
                className="text-base font-semibold text-slate-900"
              >
                Document details
              </h2>

              <button
                type="button"
                onClick={() => setDetails(null)}
                aria-label="Close document details"
                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="size-4" />
              </button>
            </div>

            {isLoadingDetails ? (
              <div className="flex items-center gap-2 py-10 text-sm text-slate-500">
                <Loader2 className="size-4 animate-spin" />
                Loading details...
              </div>
            ) : details ? (
              <dl className="mt-5 space-y-3 text-sm">
                <div>
                  <dt className="text-xs text-slate-500">Filename</dt>
                  <dd className="mt-1 break-all font-medium text-slate-900">
                    {details.filename}
                  </dd>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <dt className="text-xs text-slate-500">Status</dt>
                    <dd className="mt-1">
                      <Badge tone={getStatusTone(details.status)}>
                        {details.status}
                      </Badge>
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs text-slate-500">File size</dt>
                    <dd className="mt-1 text-slate-800">
                      {formatFileSize(details.file_size_bytes)}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs text-slate-500">File type</dt>
                    <dd className="mt-1 break-all text-slate-800">
                      {details.mime_type}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs text-slate-500">Pages</dt>
                    <dd className="mt-1 text-slate-800">
                      {details.page_count ?? 'Not available'}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs text-slate-500">Source</dt>
                    <dd className="mt-1 text-slate-800">
                      {details.source_type}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs text-slate-500">Uploaded</dt>
                    <dd className="mt-1 text-slate-800">
                      {formatDate(details.created_at)}
                    </dd>
                  </div>
                </div>

                <div>
                  <dt className="text-xs text-slate-500">Workspace</dt>
                  <dd className="mt-1 text-slate-800">
                    {getWorkspaceName(details.workspace_id, workspaces)}
                  </dd>
                </div>

                <div>
                  <dt className="text-xs text-slate-500">Document ID</dt>
                  <dd className="mt-1 break-all font-mono text-xs text-slate-600">
                    {details.id}
                  </dd>
                </div>
              </dl>
            ) : null}
          </section>
        </div>
      )}

      {/* The actual document is opened inside DocSpace. */}
      {viewingDocument && (
        <DocumentViewer
          document={viewingDocument}
          onClose={() => setViewingDocument(null)}
          onDownload={(document) => void handleDownload(document)}
        />
      )}
    </div>
  )
}

export default DocumentsPage
