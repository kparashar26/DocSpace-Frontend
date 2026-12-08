
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileText,
  Trash2,
  X,
} from 'lucide-react'
import { useApp, type DocFile, type DocItem } from '../store/context'
import Badge, { type BadgeTone } from '../components/ui/Badge'
import Button, { IconButton } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import EmptyState from '../components/ui/EmptyState'
import { SearchField, SelectField } from '../components/ui/Form'
import Modal, { ConfirmDialog } from '../components/ui/Modal'
import { buttonStyles } from '../components/ui/buttonStyles'
import PageHeader from '../components/ui/PageHeader'
import { formatDate, formatSize } from '../lib/format'
import { useBase } from '../lib/useBase'

type SortKey = 'name' | 'type' | 'size' | 'uploadedAt'
const PAGE_SIZE = 8

const TYPE_TONE: Record<string, BadgeTone> = {
  PDF: 'danger',
  DOCX: 'primary',
  TXT: 'neutral',
}

interface DocumentsProps {
  readOnly?: boolean
  title?: string
  hideDownload?: boolean
}

export default function Documents({
  readOnly = false,
  title = 'My Documents',
  hideDownload = false,
}: DocumentsProps) {
  const {
    documents,
    documentsLoading,
    documentsError,
    reloadDocuments,
    downloadDocument,
    deleteDocuments,
  } = useApp()

  const base = useBase()
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''

  const setQuery = (value: string) =>
    setParams(value ? { q: value } : {}, { replace: true })

  const [typeFilter, setTypeFilter] = useState('All')
  const [sort, setSort] = useState<{
    key: SortKey
    dir: 'asc' | 'desc'
  }>({
    key: 'uploadedAt',
    dir: 'desc',
  })

  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [toDelete, setToDelete] = useState<DocItem[] | null>(null)
  const [preview, setPreview] = useState<DocItem | null>(null)

  const types = useMemo(
    () => [
      'All',
      ...Array.from(new Set(documents.map((d) => d.type))).sort(),
    ],
    [documents],
  )

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase()

    const list = documents.filter(
      (d) =>
        (typeFilter === 'All' || d.type === typeFilter) &&
        (d.name.toLowerCase().includes(needle) ||
          d.type.toLowerCase().includes(needle)),
    )

    const dir = sort.dir === 'asc' ? 1 : -1

    return list.sort((a, b) => {
      const av = a[sort.key]
      const bv = b[sort.key]

      return (
        (typeof av === 'string'
          ? av.localeCompare(bv as string)
          : (av as number) - (bv as number)) * dir
      )
    })
  }, [documents, q, typeFilter, sort])

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, pageCount)

  const rows = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  )

  const validSelected = useMemo(() => {
    const ids = new Set(documents.map((d) => d.id))
    return new Set([...selected].filter((id) => ids.has(id)))
  }, [documents, selected])

  const toggleSort = (key: SortKey) =>
    setSort((s) =>
      s.key === key
        ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: key === 'name' || key === 'type' ? 'asc' : 'desc' },
    )

  const allOnPageSelected =
    rows.length > 0 && rows.every((d) => validSelected.has(d.id))

  const togglePage = () =>
    setSelected((prev) => {
      const next = new Set(prev)

      rows.forEach((d) =>
        allOnPageSelected ? next.delete(d.id) : next.add(d.id),
      )

      return next
    })

  const toggleOne = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev)

      if (next.has(id)) next.delete(id)
      else next.add(id)

      return next
    })

  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        description={
          readOnly
            ? 'Browse and download your available documents.'
            : 'Manage and organize all your documents in one place.'
        }
        actions={
          !readOnly && (
            <Link to={`${base}/upload`} className={buttonStyles('primary')}>
              Upload
            </Link>
          )
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row">
        <SearchField
          label="Search documents"
          placeholder="Search by name or type…"
          value={q}
          onChange={(e) => {
            setQuery(e.target.value)
            setPage(1)
          }}
          className="flex-1"
        />

        <SelectField
          label="File type"
          hideLabel
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value)
            setPage(1)
          }}
          className="sm:w-40"
        >
          {types.map((t) => (
            <option key={t} value={t}>
              {t === 'All' ? 'All types' : t}
            </option>
          ))}
        </SelectField>
      </div>

      {validSelected.size > 0 && !readOnly && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary-soft px-4 py-3"
        >
          <p className="text-sm font-medium text-primary-soft-fg">
            {validSelected.size} selected
          </p>

          <div className="flex gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setSelected(new Set())}
            >
              Clear
            </Button>

            <Button
              size="sm"
              variant="danger"
              onClick={() =>
                setToDelete(documents.filter((d) => validSelected.has(d.id)))
              }
            >
              <Trash2 size={14} aria-hidden />
              Delete selected
            </Button>
          </div>
        </div>
      )}

      <Card className="overflow-hidden">
        {documentsLoading ? (
          <p role="status" className="p-10 text-center text-sm text-muted">
            Loading documents…
          </p>
        ) : documentsError ? (
          <EmptyState
            icon={FileText}
            title="Couldn't load documents"
            description={documentsError}
            action={
              <Button variant="secondary" onClick={reloadDocuments}>
                Try again
              </Button>
            }
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={FileText}
            title={documents.length === 0 ? 'No documents yet' : 'No matching documents'}
            description={
              documents.length === 0
                ? "You don't have any available documents yet."
                : 'Try a different search or file type.'
            }
            action={
              documents.length === 0 ? (
                !readOnly && (
                  <Link to={`${base}/upload`} className={buttonStyles('primary')}>
                    Upload a document
                  </Link>
                )
              ) : (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setQuery('')
                    setTypeFilter('All')
                  }}
                >
                  Clear filters
                </Button>
              )
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Documents</caption>

              <thead className="border-b border-line bg-surface-2 text-xs tracking-wide text-muted uppercase">
                <tr>
                  {!readOnly && (
                    <th scope="col" className="w-10 px-4 py-3">
                      <input
                        type="checkbox"
                        aria-label="Select all documents on this page"
                        checked={allOnPageSelected}
                        onChange={togglePage}
                        className="h-4 w-4 accent-[var(--primary)]"
                      />
                    </th>
                  )}

                  <SortHead sort={sort} onSort={toggleSort} k="name">
                    Document
                  </SortHead>

                  <SortHead sort={sort} onSort={toggleSort} k="type">
                    Type
                  </SortHead>

                  <SortHead sort={sort} onSort={toggleSort} k="size">
                    Size
                  </SortHead>

                  <SortHead sort={sort} onSort={toggleSort} k="uploadedAt">
                    Uploaded
                  </SortHead>

                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-line">
                {rows.map((doc) => (
                  <tr
                    key={doc.id}
                    onClick={() => setPreview(doc)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        setPreview(doc)
                      }
                    }}
                    tabIndex={0}
                    role="button"
                    aria-label={`Open ${doc.name}`}
                    className="cursor-pointer transition-colors hover:bg-surface-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    {!readOnly && (
                      <td
                        className="px-4 py-3"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          aria-label={`Select ${doc.name}`}
                          checked={validSelected.has(doc.id)}
                          onChange={() => toggleOne(doc.id)}
                          className="h-4 w-4 accent-[var(--primary)]"
                        />
                      </td>
                    )}

                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="rounded-lg bg-primary-soft p-2 text-primary-soft-fg">
                          <FileText size={18} aria-hidden />
                        </span>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            setPreview(doc)
                          }}
                          className="max-w-[16rem] truncate text-left font-medium text-fg hover:text-primary hover:underline"
                        >
                          {doc.name}
                        </button>
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <Badge tone={TYPE_TONE[doc.type] ?? 'neutral'}>
                        {doc.type}
                      </Badge>
                    </td>

                    <td className="px-4 py-3 whitespace-nowrap text-muted">
                      {formatSize(doc.size)}
                    </td>

                    <td className="px-4 py-3 whitespace-nowrap text-muted">
                      {formatDate(doc.uploadedAt)}
                    </td>

                    <td
                      className="px-4 py-3"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex justify-end gap-1">
                        <IconButton
                          aria-label={`Preview ${doc.name}`}
                          onClick={() => setPreview(doc)}
                        >
                          <Eye size={17} />
                        </IconButton>

                        {!hideDownload && (
                          <IconButton
                            aria-label={`Download ${doc.name}`}
                            tone="primary"
                            onClick={() => downloadDocument(doc)}
                          >
                            <Download size={17} />
                          </IconButton>
                        )}

                        {!readOnly && (
                          <IconButton
                            aria-label={`Delete ${doc.name}`}
                            tone="danger"
                            onClick={() => setToDelete([doc])}
                          >
                            <Trash2 size={17} />
                          </IconButton>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {filtered.length > PAGE_SIZE && (
          <nav
            aria-label="Pagination"
            className="flex items-center justify-between border-t border-line px-4 py-3 text-sm text-muted"
          >
            <p>
              Showing {(safePage - 1) * PAGE_SIZE + 1}–
              {Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length}
            </p>

            <div className="flex items-center gap-1">
              <IconButton
                aria-label="Previous page"
                disabled={safePage === 1}
                onClick={() => setPage(safePage - 1)}
              >
                <ChevronLeft size={18} />
              </IconButton>

              <span className="px-2">
                {safePage} / {pageCount}
              </span>

              <IconButton
                aria-label="Next page"
                disabled={safePage === pageCount}
                onClick={() => setPage(safePage + 1)}
              >
                <ChevronRight size={18} />
              </IconButton>
            </div>
          </nav>
        )}
      </Card>

      {!readOnly && (
        <ConfirmDialog
          open={toDelete !== null}
          title={
            toDelete && toDelete.length > 1
              ? `Delete ${toDelete.length} documents?`
              : 'Delete document?'
          }
          message={
            toDelete && toDelete.length === 1
              ? `"${toDelete[0].name}" will be permanently removed from your workspace.`
              : 'These documents will be permanently removed from your workspace.'
          }
          confirmLabel="Delete"
          danger
          onCancel={() => setToDelete(null)}
          onConfirm={() => {
            if (toDelete) {
              void deleteDocuments(toDelete.map((d) => d.id))
            }

            setToDelete(null)
          }}
        />
      )}

      <PreviewModal
        key={preview?.id ?? 'none'}
        doc={preview}
        hideDownload={hideDownload}
        onClose={() => setPreview(null)}
      />
    </div>
  )
}

function SortHead({
  k,
  sort,
  onSort,
  children,
}: {
  k: SortKey
  sort: { key: SortKey; dir: 'asc' | 'desc' }
  onSort: (key: SortKey) => void
  children: string
}) {
  const active = sort.key === k

  return (
    <th
      scope="col"
      aria-sort={
        active
          ? sort.dir === 'asc'
            ? 'ascending'
            : 'descending'
          : 'none'
      }
      className="px-4 py-3 font-medium"
    >
      <button
        onClick={() => onSort(k)}
        className="inline-flex items-center gap-1 hover:text-fg"
      >
        {children}

        {active &&
          (sort.dir === 'asc' ? (
            <ArrowUp size={13} aria-hidden />
          ) : (
            <ArrowDown size={13} aria-hidden />
          ))}
      </button>
    </th>
  )
}

function PreviewModal({
  doc,
  hideDownload,
  onClose,
}: {
  doc: DocItem | null
  hideDownload: boolean
  onClose: () => void
}) {
  const { loadDocumentFile, downloadDocument } = useApp()

  const [file, setFile] = useState<DocFile | null>(null)
  const [url, setUrl] = useState<string | null>(null)

  useEffect(() => {
    if (!doc) return

    let cancelled = false
    let objectUrl: string | null = null

    void loadDocumentFile(doc).then((f) => {
      if (cancelled) return

      setFile(f)

      if (doc.type === 'PDF' && f.blob && !doc.sample) {
        objectUrl = URL.createObjectURL(f.blob)
        setUrl(objectUrl)
      }
    })

    return () => {
      cancelled = true

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl)
      }
    }
  }, [doc, loadDocumentFile])

  return (
    <Modal
      open={doc !== null}
      title={doc?.name ?? ''}
      description={
        doc
          ? `${doc.type} · ${formatSize(doc.size)} · Uploaded ${formatDate(doc.uploadedAt)}`
          : undefined
      }
      onClose={onClose}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            <X size={15} aria-hidden />
            Close
          </Button>

          {doc && !hideDownload && (
            <Button onClick={() => void downloadDocument(doc)}>
              <Download size={15} aria-hidden />
              Download
            </Button>
          )}
        </>
      }
    >
      {!file ? (
        <p className="py-8 text-center text-sm text-muted">
          Loading preview…
        </p>
      ) : url ? (
        <iframe
          title={`Preview of ${doc?.name}`}
          src={url}
          className="h-[60dvh] w-full rounded-lg border border-line"
        />
      ) : doc?.content ? (
        <pre className="max-h-[60dvh] overflow-auto rounded-lg bg-surface-2 p-4 text-sm leading-relaxed whitespace-pre-wrap text-fg">
          {doc.content.slice(0, 20000)}
        </pre>
      ) : (
        <EmptyState
          icon={FileText}
          title="No inline preview available"
          description="This file type cannot be previewed here."
        />
      )}
    </Modal>
  )
}
