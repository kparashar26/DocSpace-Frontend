
import { useEffect, useState } from 'react'
import { Download, FileText, Loader2, X } from 'lucide-react'
import mammoth from 'mammoth'
import { downloadDocument } from '../../api/documents'
import type { DocumentItem } from '../../types/document'

interface DocumentViewerProps {
  document: DocumentItem
  onClose: () => void
  onDownload: (document: DocumentItem) => void
  initialPage?: number | null
}

export function DocumentViewer({
  document,
  onClose,
  onDownload,
  initialPage = null,
}: DocumentViewerProps) {
  const [previewUrl, setPreviewUrl] = useState('')
  const [previewText, setPreviewText] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    let objectUrl = ''

    async function loadPreview() {
      setLoading(true)
      setError('')
      setPreviewUrl('')
      setPreviewText('')

      try {
        const result = await downloadDocument(document.id)
        const extension = document.filename.split('.').pop()?.toLowerCase()

        if (extension === 'pdf') {
          objectUrl = URL.createObjectURL(result.blob)

          if (cancelled) {
            URL.revokeObjectURL(objectUrl)
            return
          }

          setPreviewUrl(objectUrl)
        } else if (extension === 'txt') {
          const text = await result.blob.text()

          if (!cancelled) {
            setPreviewText(text)
          }
        } else if (extension === 'docx') {
          const arrayBuffer = await result.blob.arrayBuffer()
          const extracted = await mammoth.extractRawText({ arrayBuffer })

          if (!cancelled) {
            setPreviewText(extracted.value)
          }
        } else {
          throw new Error('This document format is not supported for preview.')
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to open this document.',
          )
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void loadPreview()

    return () => {
      cancelled = true

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl)
      }
    }
  }, [document.id, document.filename])

  // Native browser PDF viewers support the #page fragment.
  const pdfUrl =
    previewUrl && initialPage && initialPage > 0
      ? `${previewUrl}#page=${initialPage}`
      : previewUrl

  const isPdf = document.filename.toLowerCase().endsWith('.pdf')

  return (
    <div
      className="fixed inset-0 z-[70] flex flex-col bg-slate-950/60"
      role="presentation"
    >
      <section
        className="flex min-h-0 flex-1 flex-col overflow-hidden bg-white"
        role="dialog"
        aria-modal="true"
        aria-labelledby="document-viewer-title"
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <FileText className="size-5" />
            </div>

            <div className="min-w-0">
              <h2
                id="document-viewer-title"
                className="truncate text-sm font-semibold text-slate-900"
              >
                {document.filename}
              </h2>

              <p className="text-xs text-slate-500">
                {initialPage && isPdf
                  ? `Citation source · Opening page ${initialPage}`
                  : 'Document preview'}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => onDownload(document)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download className="size-4" />
              <span className="hidden sm:inline">Download</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close document viewer"
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="size-5" />
            </button>
          </div>
        </header>

        <main className="min-h-0 flex-1 overflow-auto bg-slate-100">
          {loading ? (
            <div className="flex h-full min-h-64 items-center justify-center gap-3 text-sm text-slate-600">
              <Loader2 className="size-5 animate-spin" />
              Opening document...
            </div>
          ) : error ? (
            <div className="flex h-full min-h-64 flex-col items-center justify-center gap-3 p-6 text-center">
              <FileText className="size-10 text-slate-400" />

              <p className="text-sm font-medium text-slate-800">
                Unable to preview document
              </p>

              <p className="max-w-lg text-sm text-rose-600">{error}</p>

              <button
                type="button"
                onClick={() => onDownload(document)}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
              >
                Download original file
              </button>
            </div>
          ) : pdfUrl ? (
            <iframe
              title={`Preview of ${document.filename}`}
              src={pdfUrl}
              className="h-full min-h-[70vh] w-full border-0"
            />
          ) : (
            <article className="mx-auto my-6 min-h-[70vh] max-w-4xl rounded-lg bg-white p-6 shadow-sm sm:my-8 sm:p-10">
              {previewText.trim() ? (
                <pre className="whitespace-pre-wrap break-words font-sans text-sm leading-7 text-slate-800">
                  {previewText}
                </pre>
              ) : (
                <p className="text-sm text-slate-500">
                  This document does not contain extractable text.
                </p>
              )}
            </article>
          )}
        </main>
      </section>
    </div>
  )
}
