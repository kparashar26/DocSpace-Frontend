import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Clock, MessageSquare, Plus, Trash2 } from 'lucide-react'
import { useApp, type Conversation } from '../store/context'
import { Card } from '../components/ui/Card'
import { IconButton } from '../components/ui/Button'
import EmptyState from '../components/ui/EmptyState'
import { SearchField } from '../components/ui/Form'
import { ConfirmDialog } from '../components/ui/Modal'
import { buttonStyles } from '../components/ui/buttonStyles'
import PageHeader from '../components/ui/PageHeader'
import { dayGroup, formatDate } from '../lib/format'
import { useBase } from '../lib/useBase'

const GROUP_ORDER = ['Today', 'Yesterday', 'Previous 7 days', 'Older']

export default function ChatHistory({ readOnly = false }: { readOnly?: boolean }) {
  const {
    conversations,
    conversationsLoading,
    conversationsError,
    reloadConversations,
    deleteConversation,
  } = useApp()
  const base = useBase()
  const [query, setQuery] = useState('')
  const [toDelete, setToDelete] = useState<Conversation | null>(null)
  const [now] = useState(() => Date.now())

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase()
    const matches = [...conversations]
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .filter(
        (c) =>
          c.title.toLowerCase().includes(q) ||
          c.messages.some((m) => m.content.toLowerCase().includes(q)),
      )
    const map = new Map<string, Conversation[]>()
    for (const c of matches) {
      const g = dayGroup(c.updatedAt, now)
      map.set(g, [...(map.get(g) ?? []), c])
    }
    return GROUP_ORDER.filter((g) => map.has(g)).map((g) => ({ label: g, items: map.get(g)! }))
  }, [conversations, query, now])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Chat History"
        description="View your previous conversations with DocSpace AI."
        actions={
          <Link to={`${base}/chat`} className={buttonStyles('primary')}>
            <Plus size={16} aria-hidden /> New chat
          </Link>
        }
      />

      <SearchField
        label="Search conversations"
        placeholder="Search conversations…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      {conversationsLoading ? (
        <Card>
          <p role="status" className="p-10 text-center text-sm text-muted">
            Loading conversations…
          </p>
        </Card>
      ) : conversationsError ? (
        <Card>
          <EmptyState
            icon={MessageSquare}
            title="Couldn't load conversations"
            description={conversationsError}
            action={
              <button onClick={reloadConversations} className={buttonStyles('secondary')}>
                Try again
              </button>
            }
          />
        </Card>
      ) : groups.length === 0 ? (
        <Card>
          <EmptyState
            icon={MessageSquare}
            title={
              conversations.length === 0 ? 'No conversations yet' : 'No matching conversations'
            }
            description={
              conversations.length === 0
                ? 'Start a chat to ask questions about your documents.'
                : `Nothing matches "${query}".`
            }
            action={
              conversations.length === 0 ? (
                <Link to={`${base}/chat`} className={buttonStyles('primary')}>
                  Start a new chat
                </Link>
              ) : (
                <button onClick={() => setQuery('')} className={buttonStyles('secondary')}>
                  Clear search
                </button>
              )
            }
          />
        </Card>
      ) : (
        groups.map((group) => (
          <section key={group.label} aria-label={group.label} className="space-y-3">
            <h2 className="text-xs font-semibold tracking-wider text-muted uppercase">
              {group.label}
            </h2>
            {group.items.map((chat) => {
              const last = chat.messages[chat.messages.length - 1]
              return (
                <Card
                  key={chat.id}
                  className="flex items-center justify-between gap-3 p-4 transition-shadow hover:shadow-md"
                >
                  <Link
                    to={`${base}/chat/${chat.id}`}
                    className="flex min-w-0 flex-1 items-center gap-4"
                  >
                    <span className="rounded-lg bg-primary-soft p-3 text-primary-soft-fg">
                      <MessageSquare size={20} aria-hidden />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-fg">{chat.title}</span>
                      {/* The server's list has no messages until a chat is opened. */}
                      {chat.messagesLoaded !== false && (
                        <>
                          <span className="mt-0.5 block truncate text-sm text-muted">
                            {last?.content}
                          </span>
                          <span className="mt-0.5 block text-xs text-muted">
                            {chat.messages.length} messages
                          </span>
                        </>
                      )}
                    </span>
                  </Link>

                  <div className="flex shrink-0 items-center gap-2">
                    <span className="hidden items-center gap-1.5 text-sm text-muted sm:flex">
                      <Clock size={15} aria-hidden />
                      {formatDate(chat.updatedAt)}
                    </span>
                    {!readOnly && (
                      <IconButton
                        aria-label={`Delete ${chat.title}`}
                        tone="danger"
                        onClick={() => setToDelete(chat)}
                      >
                        <Trash2 size={17} />
                      </IconButton>
                    )}
                  </div>
                </Card>
              )
            })}
          </section>
        ))
      )}

      {!readOnly && (
        <ConfirmDialog
          open={toDelete !== null}
          title="Delete conversation?"
          message={`"${toDelete?.title ?? ''}" will be permanently removed.`}
          confirmLabel="Delete"
          danger
          onCancel={() => setToDelete(null)}
          onConfirm={() => {
            if (toDelete) void deleteConversation(toDelete.id)
            setToDelete(null)
          }}
        />
      )}
    </div>
  )
}