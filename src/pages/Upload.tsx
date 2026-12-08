import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertCircle, CheckCircle2, FileText, Loader2, UploadCloud, X } from 'lucide-react'
import Button, { IconButton } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import PageHeader from '../components/ui/PageHeader'
import { useApp } from '../store/context'
import { cn } from '../lib/cn'
import { formatSize, uid } from '../lib/format'
import { useBase } from '../lib/useBase'

const ALLOWED = ['pdf', 'docx', 'txt']
const MAX_BYTES = 25 * 1024 * 1024

type Status = 'queued' | 'uploading' | 'done' | 'error'
interface QueueItem {
  key: string
  file: File
  status: Status
}

export default function Upload() {
  const { addDocument, toast } = useApp()
  const navigate = useNavigate()
  const base = useBase()
  const inputRef = useRef<HTMLInputElement>(null)

  const [queue, setQueue] = useState<QueueItem[]>([])
  const [errors, setErrors] = useState<string[]>([])
  const [dragging, setDragging] = useState(false)
  const [uploading, setUploading] = useState(false)

  const pick = (files: FileList | File[] | null | undefined) => {
    if (!files) return
    const problems: string[] = []
    const accepted: QueueItem[] = []

    for (const file of Array.from(files)) {
      const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
      if (!ALLOWED.includes(ext))
        problems.push(`"${file.name}": only PDF, DOCX and TXT files are supported.`)
      else if (file.size > MAX_BYTES)
        problems.push(`"${file.name}": larger than ${formatSize(MAX_BYTES)}.`)
      else accepted.push({ key: uid(), file, status: 'queued' })
    }

    setErrors(problems)
    setQueue((q) => [...q, ...accepted])
  }

  const setStatus = (key: string, status: Status) =>
    setQueue((q) => q.map((i) => (i.key === key ? { ...i, status } : i)))

  const upload = async () => {
    setUploading(true)
    let ok = 0
    let failed = 0
    for (const item of queue.filter((i) => i.status !== 'done')) {
      setStatus(item.key, 'uploading')
      try {
        await addDocument(item.file)
        setStatus(item.key, 'done')
        ok++
      } catch {
        setStatus(item.key, 'error')
        failed++
      }
    }
    setUploading(false)
    if (ok > 0) toast(ok === 1 ? 'Document uploaded' : `${ok} documents uploaded`)
    // Leave the page only if everything went through; otherwise let the user retry failures.
    if (failed === 0) navigate(`${base}/documents`)
  }

  const done = queue.filter((i) => i.status === 'done').length
  const pending = queue.filter((i) => i.status !== 'done').length

  return (
    <div className="space-y-6">
      <PageHeader
        title="Upload Documents"
        description="Upload your documents to DocSpace and chat with them using AI."
      />

      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          pick(e.dataTransfer.files)
        }}
        className={cn(
          'rounded-xl border-2 border-dashed bg-surface p-10 text-center transition-colors sm:p-12',
          dragging ? 'border-primary bg-primary-soft' : 'border-line',
        )}
      >
        <UploadCloud size={44} className="mx-auto text-primary" aria-hidden />
        <h2 className="mt-4 text-lg font-semibold text-fg">Drag and drop your files here</h2>
        <p className="mt-1.5 text-sm text-muted">
          PDF, DOCX or TXT · up to {formatSize(MAX_BYTES)} each · multiple files allowed
        </p>
        <Button
          size="lg"
          className="mt-6"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
        >
          Choose files
        </Button>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".pdf,.docx,.txt"
          className="sr-only"
          tabIndex={-1}
          aria-label="Choose files to upload"
          onChange={(e) => {
            pick(e.target.files)
            e.target.value = ''
          }}
        />
      </div>

      {errors.length > 0 && (
        <ul
          role="alert"
          className="space-y-1 rounded-xl border border-danger/30 bg-danger-soft p-4 text-sm text-danger-soft-fg"
        >
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}

      {queue.length > 0 && (
        <Card className="divide-y divide-line">
          {queue.map((item) => (
            <div key={item.key} className="flex items-center justify-between gap-3 p-4">
              <div className="flex min-w-0 items-center gap-3">
                <FileText className="shrink-0 text-primary" size={22} aria-hidden />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-fg">{item.file.name}</p>
                  <p className="text-xs text-muted">{formatSize(item.file.size)}</p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2 text-sm">
                {item.status === 'uploading' && (
                  <span className="flex items-center gap-1.5 text-muted">
                    <Loader2 size={16} className="animate-spin" aria-hidden /> Uploading…
                  </span>
                )}
                {item.status === 'done' && (
                  <span className="flex items-center gap-1.5 text-success-soft-fg">
                    <CheckCircle2 size={16} aria-hidden /> Uploaded
                  </span>
                )}
                {item.status === 'error' && (
                  <span className="flex items-center gap-1.5 text-danger-soft-fg">
                    <AlertCircle size={16} aria-hidden /> Failed
                  </span>
                )}
                {(item.status === 'queued' || item.status === 'error') && !uploading && (
                  <IconButton
                    aria-label={`Remove ${item.file.name}`}
                    tone="danger"
                    onClick={() => setQueue((q) => q.filter((i) => i.key !== item.key))}
                  >
                    <X size={18} />
                  </IconButton>
                )}
              </div>
            </div>
          ))}

          <div className="space-y-3 p-4">
            <div
              role="progressbar"
              aria-label="Upload progress"
              aria-valuemin={0}
              aria-valuemax={queue.length}
              aria-valuenow={done}
              className="h-1.5 overflow-hidden rounded-full bg-surface-2"
            >
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{ width: `${(done / queue.length) * 100}%` }}
              />
            </div>
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted">
                {done} of {queue.length} uploaded
              </p>
              <div className="flex gap-2">
                <Button variant="secondary" disabled={uploading} onClick={() => setQueue([])}>
                  Clear
                </Button>
                <Button disabled={uploading || pending === 0} onClick={() => void upload()}>
                  {uploading ? 'Uploading…' : `Upload ${pending} file${pending === 1 ? '' : 's'}`}
                </Button>
              </div>
            </div>
          </div>
        </Card>
      )}
    </div>
  )
}
