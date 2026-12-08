
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Bot,
  Clock3,
  Download,
  FileText,
  Files,
  HardDrive,
  MessageSquare,
  Sparkles,
  Upload,
} from 'lucide-react'
import { useApp } from '../store/context'
import { Card, StatCard } from '../components/ui/Card'
import EmptyState from '../components/ui/EmptyState'
import { IconButton } from '../components/ui/Button'
import { buttonStyles } from '../components/ui/buttonStyles'
import NotificationsMenu from '../layouts/NotificationsMenu'
import { formatDate, formatSize, greeting } from '../lib/format'
import { useBase } from '../lib/useBase'

const STORAGE_LIMIT = 10 * 1024 * 1024 * 1024
const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000

export default function Dashboard({ readOnly = false }: { readOnly?: boolean }) {
  const {
    documents,
    documentsLoading,
    documentsError,
    conversations,
    conversationsLoading,
    downloadDocument,
    profile,
  } = useApp()

  const base = useBase()
  const navigate = useNavigate()
  const [now] = useState(() => Date.now())

  const used = documents.reduce((sum, d) => sum + d.size, 0)
  const usedPct = Math.min(100, (used / STORAGE_LIMIT) * 100)

  const recentCount = documents.filter(
    (d) => now - d.uploadedAt < THIRTY_DAYS,
  ).length

  const recentDocs = [...documents]
    .sort((a, b) => b.uploadedAt - a.uploadedAt)
    .slice(0, 4)

  const recentChats = [...conversations]
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, 4)

  const firstName = profile.name.trim().split(/\s+/)[0] || 'there'

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Compact welcome header */}
      <div className="relative overflow-hidden rounded-xl border border-line bg-surface px-4 py-3.5 shadow-sm sm:px-5">
        <div className="pointer-events-none absolute -right-10 -top-14 h-36 w-36 rounded-full bg-primary/5 blur-3xl" />

        <div className="relative flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="mb-1 flex items-center gap-1.5 text-xs font-medium text-primary-soft-fg">
              <Sparkles size={13} aria-hidden />
              Your workspace at a glance
            </div>

            <h1 className="text-xl font-bold tracking-tight text-fg sm:text-2xl">
              {greeting()}, {firstName}
            </h1>

            <p className="mt-1 text-xs leading-5 text-muted sm:text-sm">
              Your documents, conversations, and AI workspace in one place.
            </p>
          </div>

          {/* Notification moved to the far right */}
          <div className="relative z-10 ml-auto flex shrink-0 items-center justify-end pr-1 sm:pr-2">
            <NotificationsMenu variant="page" />
          </div>
        </div>
      </div>

      {/* Compact statistics */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 [&>div]:!min-h-0 [&>div]:!p-3.5">
        <StatCard
          title="Total documents"
          value={String(documents.length)}
          icon={Files}
          hint="Documents in your workspace"
          onClick={() => navigate(`${base}/documents`)}
        />

        <StatCard
          title="Storage used"
          value={formatSize(used)}
          icon={HardDrive}
          onClick={() => navigate(`${base}/documents`)}
          hint={
            <div className="mt-1">
              <div
                role="progressbar"
                aria-label="Storage used"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(usedPct)}
                className="h-1.5 overflow-hidden rounded-full bg-surface-2"
              >
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{
                    width: `${Math.max(usedPct, used > 0 ? 2 : 0)}%`,
                  }}
                />
              </div>
              <p className="mt-1 text-xs">of 10 GB available</p>
            </div>
          }
        />

        <StatCard
          title="Recent uploads"
          value={String(recentCount)}
          icon={Upload}
          hint="Uploaded in the last 30 days"
          onClick={() =>
            navigate(readOnly ? `${base}/documents` : `${base}/upload`)
          }
        />
      </div>

      {/* Compact AI assistant banner */}
      <div className="relative overflow-hidden rounded-xl bg-primary px-4 py-4 text-primary-fg shadow-sm sm:px-5 sm:py-5">
        <div className="pointer-events-none absolute -right-8 -top-16 h-48 w-48 rounded-full border-[25px] border-white/5" />

        <div className="relative flex items-center justify-between gap-4">
          <div className="min-w-0 max-w-xl">
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[10px] font-medium">
              <Sparkles size={12} aria-hidden />
              AI-powered document assistant
            </div>

            <h2 className="text-lg font-bold tracking-tight sm:text-xl">
              Your documents have answers.
            </h2>

            <p className="mt-1.5 max-w-lg text-xs leading-5 text-white/80 sm:text-sm">
              Ask questions about your documents and get AI-generated answers
              with their sources.
            </p>

            <Link
              to={`${base}/chat`}
              className="mt-3 inline-flex items-center gap-2 rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-indigo-700 shadow-sm transition hover:bg-indigo-50"
            >
              Start a conversation
              <ArrowRight size={14} aria-hidden />
            </Link>
          </div>

          <div className="hidden h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/10 md:flex">
            <Bot size={42} strokeWidth={1.3} aria-hidden />
          </div>
        </div>
      </div>

      {/* Documents and conversations */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        {/* Recent documents */}
        <Card className="overflow-hidden p-0 xl:col-span-2">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <div>
              <div className="flex items-center gap-2">
                <Files size={16} className="text-primary-soft-fg" aria-hidden />
                <h2 className="text-sm font-semibold text-fg">Recent documents</h2>
              </div>
              <p className="mt-0.5 text-[11px] text-muted">
                Your latest uploaded files
              </p>
            </div>

            <Link
              to={`${base}/documents`}
              className="inline-flex items-center gap-1 text-xs font-medium text-primary-soft-fg transition hover:underline"
            >
              View all
              <ArrowRight size={13} aria-hidden />
            </Link>
          </div>

          <div className="p-3">
            {documentsLoading ? (
              <p role="status" className="py-7 text-center text-xs text-muted">
                Loading documents…
              </p>
            ) : documentsError ? (
              <p role="alert" className="py-7 text-center text-xs text-danger-soft-fg">
                {documentsError}
              </p>
            ) : recentDocs.length === 0 ? (
              <EmptyState
                icon={FileText}
                title="No documents yet"
                description={
                  readOnly
                    ? undefined
                    : 'Upload your first document to get started.'
                }
                action={
                  !readOnly && (
                    <Link
                      to={`${base}/upload`}
                      className={buttonStyles('primary')}
                    >
                      <Upload size={14} aria-hidden />
                      Upload a document
                    </Link>
                  )
                }
              />
            ) : (
              <ul className="space-y-1.5">
                {recentDocs.map((doc) => (
                  <li
                    key={doc.id}
                    className="group flex items-center justify-between gap-2 rounded-lg border border-transparent px-2.5 py-2 transition hover:border-line hover:bg-surface-2"
                  >
                    <Link
                      to={`${base}/documents?q=${encodeURIComponent(doc.name)}`}
                      className="flex min-w-0 flex-1 items-center gap-2.5"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary-soft-fg">
                        <FileText size={17} aria-hidden />
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-semibold text-fg">
                          {doc.name}
                        </span>

                        <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-muted">
                          <span>{formatSize(doc.size)}</span>
                          <span>·</span>
                          <span>{formatDate(doc.uploadedAt)}</span>
                        </span>
                      </span>
                    </Link>

                    <IconButton
                      aria-label={`Download ${doc.name}`}
                      tone="primary"
                      onClick={() => downloadDocument(doc)}
                    >
                      <Download size={15} />
                    </IconButton>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>

        {/* Recent chats */}
        <Card className="overflow-hidden p-0">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <div>
              <div className="flex items-center gap-2">
                <MessageSquare
                  size={16}
                  className="text-primary-soft-fg"
                  aria-hidden
                />
                <h2 className="text-sm font-semibold text-fg">Recent chats</h2>
              </div>
              <p className="mt-0.5 text-[11px] text-muted">
                Continue where you left off
              </p>
            </div>

            <Link
              to={`${base}/history`}
              className="text-xs font-medium text-primary-soft-fg hover:underline"
            >
              View all
            </Link>
          </div>

          <div className="p-3">
            {conversationsLoading ? (
              <p role="status" className="py-6 text-center text-xs text-muted">
                Loading conversations…
              </p>
            ) : recentChats.length === 0 ? (
              <div className="flex flex-col items-center py-7 text-center">
                <span className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-surface-2 text-muted">
                  <MessageSquare size={19} aria-hidden />
                </span>
                <p className="text-xs font-medium text-fg">
                  No conversations yet
                </p>
                <p className="mt-1 text-[11px] text-muted">
                  Start chatting with your documents.
                </p>
                <Link
                  to={`${base}/chat`}
                  className="mt-3 text-xs font-medium text-primary-soft-fg hover:underline"
                >
                  Start a chat
                </Link>
              </div>
            ) : (
              <ul className="space-y-1">
                {recentChats.map((chat) => (
                  <li key={chat.id}>
                    <Link
                      to={`${base}/chat/${chat.id}`}
                      className="group flex items-start gap-2.5 rounded-lg px-2.5 py-2 transition hover:bg-surface-2"
                    >
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary-soft-fg">
                        <MessageSquare size={14} aria-hidden />
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-medium text-fg transition group-hover:text-primary-soft-fg">
                          {chat.title}
                        </span>

                        <span className="mt-1 flex items-center gap-1.5 text-[10px] text-muted">
                          <Clock3 size={11} aria-hidden />
                          {formatDate(chat.updatedAt)}
                        </span>
                      </span>

                      <ArrowRight
                        size={13}
                        className="mt-1.5 shrink-0 text-muted opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100"
                        aria-hidden
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>
      </div>
    </div>
  )
}
