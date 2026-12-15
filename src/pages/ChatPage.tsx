
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import {
  Bot,
  Check,
  ChevronDown,
  FileText,
  MessageSquare,
  Pencil,
  Plus,
  RefreshCw,
  Send,
  StopCircle,
  Trash2,
  User,
  X,
} from 'lucide-react'

import {
  createConversation,
  deleteConversation,
  getConversations,
  getMessages,
  renameConversation,
  streamChatMessage,
} from '../api/chat'
import { getWorkspaces } from '../api/workspaces'
import {
  downloadDocument,
  getDocument,
} from '../api/documents'
import { DocumentViewer } from '../components/documents/DocumentViewer'
import { ApiError } from '../api/errors'

import type { DocumentItem } from '../types/document'

import type {
  ChatMessage,
  Conversation,
  Citation,
  ChatStreamStage,
} from '../types/chat'
import type { Workspace } from '../types/workspace'


// Convert backend and network errors into readable messages.
function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 403) {
      return 'You do not have permission to use AI Chat. Ask your administrator for the chat.use permission.'
    }

    if (error.status === 503) {
      return 'The AI service is currently unavailable. Check that Ollama and the backend AI service are running.'
    }

    if (error.status === 0) {
      return error.message
    }

    return error.detail
  }

  if (error instanceof Error) {
    return error.message
  }

  return 'Something went wrong. Please try again.'
}

// Format timestamps returned by the backend.
function formatTime(value: string): string {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return ''
  }

  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })
}

// Give conversations a readable fallback title.
function conversationLabel(conversation: Conversation): string {
  return conversation.title?.trim() || 'New conversation'
}

// Display retrieved document citations and allow users to open their source.
function CitationList({
  citations,
  onOpenCitation,
}: {
  citations: Citation[]
  onOpenCitation: (citation: Citation) => void
}) {
  if (citations.length === 0) {
    return null
  }

  return (
    <div className="mt-4 border-t border-slate-200 pt-3">
      <p className="mb-2 text-xs font-semibold text-slate-600">
        Sources used
      </p>

      <div className="flex flex-wrap gap-2">
        {citations.map((citation, index) => {
          const pageLabel =
            citation.page_start != null
              ? citation.page_end != null &&
                citation.page_end !== citation.page_start
                ? `Pages ${citation.page_start}–${citation.page_end}`
                : `Page ${citation.page_start}`
              : `Chunk ${citation.chunk_index + 1}`

          return (
            <button
              key={`${citation.chunk_id}-${index}`}
              type="button"
              onClick={() => onOpenCitation(citation)}
              disabled={!citation.document_id}
              className="flex max-w-full items-start gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-left transition hover:border-indigo-300 hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60"
              title={`Open ${citation.filename}`}
            >
              <FileText className="mt-0.5 size-4 shrink-0 text-indigo-600" />

              <span className="min-w-0">
                <span className="block max-w-64 truncate text-xs font-medium text-slate-800">
                  {citation.filename}
                </span>

                <span className="mt-0.5 block text-[11px] text-slate-500">
                  {pageLabel}
                  {citation.score != null
                    ? ` · Match ${(citation.score * 100).toFixed(1)}%`
                    : ''}
                </span>

                <span className="mt-1 block text-[10px] font-medium text-indigo-600">
                  Open source
                </span>
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

// Render one message from either the user or DocSpace AI.
function MessageBubble({
  message,
  onOpenCitation,
}: {
  message: ChatMessage
  onOpenCitation: (citation: Citation) => void
}) {
  const isUser = message.role === 'user'

  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      <div
        className={`flex size-8 shrink-0 items-center justify-center rounded-full ${
          isUser ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-white'
        }`}
      >
        {isUser ? <User className="size-4" /> : <Bot className="size-4" />}
      </div>

      <div className={`min-w-0 max-w-[85%] ${isUser ? 'items-end' : 'items-start'}`}>
        <div
          className={`rounded-2xl px-4 py-3 ${
            isUser
              ? 'rounded-tr-sm bg-indigo-600 text-white'
              : 'rounded-tl-sm border border-slate-200 bg-white text-slate-800'
          }`}
        >
          <p className="whitespace-pre-wrap break-words text-sm leading-7">
            {message.content}
          </p>
        </div>

        <p className={`mt-1.5 text-[11px] text-slate-400 ${isUser ? 'text-right' : 'text-left'}`}>
          {isUser ? 'You' : 'DocSpace AI'}
          {message.created_at ? ` · ${formatTime(message.created_at)}` : ''}
        </p>

        {!isUser && (
          <CitationList
            citations={message.citations ?? []}
            onOpenCitation={onOpenCitation}
          />
        )}
      </div>
    </div>
  )
}

export function ChatPage() {
  // Conversations and workspaces come from the backend APIs.
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [workspaces, setWorkspaces] = useState<Workspace[]>([])

  // Current conversation and its messages.
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])

  // User's selected workspace and message input.
  const [workspaceId, setWorkspaceId] = useState('')
  const [question, setQuestion] = useState('')

  // Loading and action states.
  const [isLoadingConversations, setIsLoadingConversations] = useState(true)
  const [isLoadingMessages, setIsLoadingMessages] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const [streamStage, setStreamStage] = useState<ChatStreamStage | null>(null)
  const [streamStageMessage, setStreamStageMessage] = useState('')
  const [streamingAnswer, setStreamingAnswer] = useState('')

  // Conversation title editing.
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingTitle, setEditingTitle] = useState('')

  // Error messages.
  const [error, setError] = useState<string | null>(null)
  const [workspaceError, setWorkspaceError] = useState<string | null>(null)

  // The selected document and cited page shown in the document viewer.
  const [viewingCitation, setViewingCitation] = useState<{
    document: DocumentItem
    page: number | null
  } | null>(null)

  // Refs allow DOM access without causing additional renders.
  const messageEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const abortControllerRef = useRef<AbortController | null>(null)

  // Skip history loading immediately after creating a conversation.
  const skipHistoryForIdRef = useRef<string | null>(null)

  // Load the authenticated user's conversations.
  const loadConversations = useCallback(async () => {
    setIsLoadingConversations(true)
    setError(null)

    try {
      const result = await getConversations()
      setConversations(result)

      setActiveConversationId((current) => {
        if (current && result.some((item) => item.id === current)) {
          return current
        }

        return result[0]?.id ?? null
      })
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setIsLoadingConversations(false)
    }
  }, [])

  // Load workspaces for the chat workspace selector.
  const loadWorkspaceOptions = useCallback(async () => {
    try {
      const result = await getWorkspaces()
      setWorkspaces(result)
      setWorkspaceError(null)
    } catch (err) {
      setWorkspaceError(getErrorMessage(err))
    }
  }, [])

  // Initial loading is scheduled after the effect runs.
  // This avoids synchronous state updates inside useEffect.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadConversations()
      void loadWorkspaceOptions()
    }, 0)

    return () => window.clearTimeout(timer)
  }, [loadConversations, loadWorkspaceOptions])

  // Load saved messages when the selected conversation changes.
  useEffect(() => {
    let cancelled = false

    // Defer state updates so the effect itself does not update state
    // synchronously during React's effect processing.
    const timer = window.setTimeout(() => {
      if (!activeConversationId) {
        setMessages([])
        setIsLoadingMessages(false)
        return
      }

      // A newly created conversation has no saved messages yet.
      if (skipHistoryForIdRef.current === activeConversationId) {
        skipHistoryForIdRef.current = null
        setMessages([])
        setIsLoadingMessages(false)
        return
      }

      async function loadHistory() {
        setIsLoadingMessages(true)
        setError(null)

        try {
          const result = await getMessages(activeConversationId!)

          if (!cancelled) {
            setMessages(result)
          }
        } catch (err) {
          if (!cancelled) {
            setError(getErrorMessage(err))
            setMessages([])
          }
        } finally {
          if (!cancelled) {
            setIsLoadingMessages(false)
          }
        }
      }

      void loadHistory()
    }, 0)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [activeConversationId])

  // Keep the latest message visible.
  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isSending, isLoadingMessages])

  // Create a new conversation in PostgreSQL through the backend.
  async function handleNewConversation() {
    if (isSending || isCreating) return

    setIsCreating(true)
    setError(null)

    try {
      const conversation = await createConversation({
        title: 'New conversation',
      })

      setConversations((current) => [
        conversation,
        ...current.filter((item) => item.id !== conversation.id),
      ])

      skipHistoryForIdRef.current = conversation.id
      setActiveConversationId(conversation.id)
      setMessages([])
      setQuestion('')
      setEditingId(null)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setIsCreating(false)
    }
  }

  // Rename an existing conversation.
  async function handleRename(conversationId: string) {
    const title = editingTitle.trim()

    if (!title) {
      setError('Conversation title cannot be empty.')
      return
    }

    setError(null)

    try {
      const updated = await renameConversation(conversationId, { title })

      setConversations((current) =>
        current.map((item) => item.id === conversationId ? updated : item),
      )

      setEditingId(null)
      setEditingTitle('')
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  // Delete a conversation after confirmation.
  async function handleDelete(conversation: Conversation) {
    if (isSending || isCreating) return

    const confirmed = window.confirm(
      `Delete "${conversationLabel(conversation)}" and all its messages? This cannot be undone.`,
    )

    if (!confirmed) return

    setError(null)

    try {
      await deleteConversation(conversation.id)

      const remaining = conversations.filter(
        (item) => item.id !== conversation.id,
      )

      setConversations(remaining)

      if (activeConversationId === conversation.id) {
        const nextId = remaining[0]?.id ?? null
        setActiveConversationId(nextId)
        setMessages([])
      }

      if (editingId === conversation.id) {
        setEditingId(null)
        setEditingTitle('')
      }
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  // Open the source document associated with a citation.
  async function handleOpenCitation(citation: Citation) {
    if (!citation.document_id) {
      setError('This citation does not contain a document reference.')
      return
    }

    setError(null)

    try {
      const document = await getDocument(citation.document_id)

      setViewingCitation({
        document,
        page:
          citation.page_start != null && citation.page_start > 0
            ? citation.page_start
            : null,
      })
    } catch (err) {
      setError(
        `Unable to open "${citation.filename}": ${getErrorMessage(err)}`,
      )
    }
  }

  // Download a document from the citation viewer.
  async function handleCitationDownload(document: DocumentItem) {
    try {
      const result = await downloadDocument(document.id)
      const objectUrl = URL.createObjectURL(result.blob)
      const anchor = window.document.createElement('a')

      anchor.href = objectUrl
      anchor.download = result.filename || document.filename

      window.document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()

      window.setTimeout(() => {
        URL.revokeObjectURL(objectUrl)
      }, 1000)
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  // Send a question and progressively render the backend's SSE response.
  async function handleSend(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault()
    const text = question.trim()
    if (!text || isSending || isLoadingMessages) return

    setQuestion('')
    setError(null)
    setIsSending(true)
    setStreamStage(null)
    setStreamStageMessage('Starting your request…')
    setStreamingAnswer('')

    let conversationId = activeConversationId
    let optimisticMessageId: string | null = null
    let userMessagePersisted = false
    const controller = new AbortController()
    abortControllerRef.current = controller

    try {
      if (!conversationId) {
        const created = await createConversation({ title: text.slice(0, 80) })
        conversationId = created.id
        skipHistoryForIdRef.current = created.id
        setActiveConversationId(created.id)
        setConversations((current) => [created, ...current.filter((item) => item.id !== created.id)])
      }

      const optimisticMessage: ChatMessage = {
        id: `pending-${Date.now()}`, conversation_id: conversationId, role: 'user',
        content: text, created_at: new Date().toISOString(), citations: [],
      }
      optimisticMessageId = optimisticMessage.id
      setMessages((current) => [...current, optimisticMessage])

      await streamChatMessage(
        conversationId,
        { question: text, workspace_id: workspaceId || null, limit: 5 },
        {
          onStart: ({ user_message }) => {
            userMessagePersisted = true
            setMessages((current) => [...current.filter((item) => item.id !== optimisticMessageId), user_message])
          },
          onStage: ({ stage, message }) => { setStreamStage(stage); setStreamStageMessage(message) },
          onToken: (token) => setStreamingAnswer((current) => current + token),
          onComplete: ({ user_message, assistant_message }) => {
            setMessages((current) => [...current.filter((item) => item.id !== optimisticMessageId), user_message, assistant_message])
            setStreamingAnswer(''); setStreamStage(null); setStreamStageMessage('')
          },
          onCancelled: () => setStreamStageMessage('Generation stopped.'),
        },
        controller.signal,
      )

      const currentConversation = conversations.find((item) => item.id === conversationId)
      if (currentConversation && (!currentConversation.title || currentConversation.title === 'New conversation')) {
        try {
          const updated = await renameConversation(conversationId, { title: text.slice(0, 80) })
          setConversations((current) => current.map((item) => item.id === conversationId ? updated : item))
        } catch { /* The persisted answer remains successful if renaming fails. */ }
      }
      void loadConversations()
    } catch (err) {
      const wasAborted = controller.signal.aborted || (err instanceof DOMException && err.name === 'AbortError')
      if (!userMessagePersisted && optimisticMessageId) setMessages((current) => current.filter((item) => item.id !== optimisticMessageId))
      if (!userMessagePersisted) setQuestion(text)
      setError(wasAborted
        ? (userMessagePersisted ? 'Generation stopped. Your question is saved; no completed AI answer was stored.' : 'Generation stopped before your question was saved.')
        : getErrorMessage(err))
      setStreamingAnswer(''); setStreamStage(null); setStreamStageMessage('')
      if (userMessagePersisted) {
        void loadConversations()
      } else if (conversationId) {
        // The server commits the user message before its first SSE event.
        try { setMessages(await getMessages(conversationId)) } catch { /* Keep current messages if history cannot be refreshed. */ }
      }
    } finally {
      if (abortControllerRef.current === controller) abortControllerRef.current = null
      setIsSending(false)
      textareaRef.current?.focus()
    }
  }

  function handleStopGeneration() { abortControllerRef.current?.abort() }
  // Enter sends; Shift + Enter creates a new line.
  function handleComposerKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      void handleSend()
    }
  }

  const activeConversation = conversations.find(
    (item) => item.id === activeConversationId,
  )

  return (
    <div className="flex h-[calc(100dvh-9rem)] min-h-[520px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      {/* Conversation sidebar */}
      <aside className="flex w-64 shrink-0 flex-col border-r border-slate-200 bg-slate-50/70 max-md:w-16">
        <div className="border-b border-slate-200 p-3">
          <button
            type="button"
            onClick={() => void handleNewConversation()}
            disabled={isCreating || isSending}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            title="Start a new conversation"
          >
            {isCreating
              ? <RefreshCw className="size-4 animate-spin" />
              : <Plus className="size-4" />}
            <span className="max-md:hidden">New chat</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          <div className="mb-2 flex items-center justify-between px-2 pt-2">
            <p className="text-[11px] font-semibold tracking-wide text-slate-400 uppercase max-md:hidden">
              Recent conversations
            </p>

            <button
              type="button"
              onClick={() => void loadConversations()}
              disabled={isLoadingConversations || isSending || isCreating}
              className="rounded-md p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700 disabled:opacity-40"
              aria-label="Refresh conversations"
              title="Refresh conversations"
            >
              <RefreshCw className={`size-3.5 ${isLoadingConversations ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {isLoadingConversations ? (
            <div className="px-2 py-4 text-xs text-slate-400 max-md:hidden">
              Loading...
            </div>
          ) : conversations.length === 0 ? (
            <p className="px-2 py-4 text-xs text-slate-400 max-md:hidden">
              No conversations yet.
            </p>
          ) : (
            <div className="space-y-1">
              {conversations.map((conversation) => (
                <div
                  key={conversation.id}
                  className={`group rounded-lg ${
                    activeConversationId === conversation.id
                      ? 'bg-indigo-100/80'
                      : 'hover:bg-slate-100'
                  }`}
                >
                  {editingId === conversation.id ? (
                    <div className="flex items-center gap-1 p-1 max-md:hidden">
                      <input
                        value={editingTitle}
                        onChange={(event) => setEditingTitle(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter') {
                            event.preventDefault()
                            void handleRename(conversation.id)
                          }
                        }}
                        autoFocus
                        maxLength={120}
                        aria-label="Conversation title"
                        className="h-8 min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-2 text-xs outline-none focus:border-indigo-500"
                      />

                      <button
                        type="button"
                        onClick={() => void handleRename(conversation.id)}
                        disabled={isSending || isCreating}
                        className="rounded p-1 text-green-600 hover:bg-green-50 disabled:opacity-40"
                        aria-label="Save title"
                      >
                        <Check className="size-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        disabled={isSending || isCreating}
                        className="rounded p-1 text-slate-400 hover:bg-slate-200 disabled:opacity-40"
                        aria-label="Cancel rename"
                      >
                        <X className="size-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center">
                      <button
                        type="button"
                        onClick={() => setActiveConversationId(conversation.id)}
                        disabled={isSending || isCreating}
                        className="flex min-w-0 flex-1 items-center gap-2 px-2 py-2.5 text-left disabled:cursor-not-allowed disabled:opacity-50"
                        title={conversationLabel(conversation)}
                      >
                        <MessageSquare className="size-4 shrink-0 text-slate-400" />
                        <span className="truncate text-xs font-medium text-slate-700 max-md:hidden">
                          {conversationLabel(conversation)}
                        </span>
                      </button>

                      <div className="mr-1 hidden items-center group-hover:flex">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(conversation.id)
                            setEditingTitle(conversationLabel(conversation))
                          }}
                          disabled={isSending || isCreating}
                          className="rounded p-1 text-slate-400 hover:bg-white hover:text-slate-700 disabled:opacity-40"
                          aria-label="Rename conversation"
                          title="Rename"
                        >
                          <Pencil className="size-3" />
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleDelete(conversation)}
                          disabled={isSending || isCreating}
                          className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40"
                          aria-label="Delete conversation"
                          title="Delete"
                        >
                          <Trash2 className="size-3" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="border-t border-slate-200 p-3 max-md:hidden">
          <p className="text-[11px] leading-5 text-slate-400">
            Your conversations are saved to your DocSpace account.
          </p>
        </div>
      </aside>

      {/* Main chat window */}
      <section className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Bot className="size-4" />
            </div>

            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold text-slate-900">
                {activeConversation
                  ? conversationLabel(activeConversation)
                  : 'DocSpace AI'}
              </h2>
              <p className="text-[11px] text-slate-500">
                Answers grounded in your documents
              </p>
            </div>
          </div>

          {/* Workspace selection controls which documents RAG searches. */}
          <div className="flex min-w-0 items-center gap-2">
            <label htmlFor="chat-workspace" className="sr-only">
              Search workspace
            </label>

            <div className="relative">
              <select
                id="chat-workspace"
                value={workspaceId}
                onChange={(event) => setWorkspaceId(event.target.value)}
                disabled={isSending}
                className="h-9 max-w-48 appearance-none rounded-lg border border-slate-200 bg-white py-1 pr-8 pl-3 text-xs text-slate-700 outline-none focus:border-indigo-500 disabled:opacity-50"
              >
                <option value="">All workspaces</option>
                {workspaces.map((workspace) => (
                  <option key={workspace.id} value={workspace.id}>
                    {workspace.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute top-2.5 right-2 size-3.5 text-slate-400" />
            </div>
          </div>
        </header>

        {error && (
          <div
            role="alert"
            className="mx-4 mt-3 flex items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700 sm:mx-5"
          >
            <p>{error}</p>
            <button
              type="button"
              onClick={() => setError(null)}
              aria-label="Dismiss error"
              className="shrink-0 rounded p-0.5 hover:bg-red-100"
            >
              <X className="size-3.5" />
            </button>
          </div>
        )}

        {workspaceError && (
          <div className="mx-4 mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 sm:mx-5">
            Workspace list could not be loaded: {workspaceError}
          </div>
        )}

        {/* Messages and welcome screen */}
        <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
          {isLoadingMessages ? (
            <div className="flex h-full items-center justify-center text-sm text-slate-500">
              <RefreshCw className="mr-2 size-4 animate-spin" />
              Loading conversation...
            </div>
          ) : messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center px-4 text-center">
              <div className="flex size-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                <Bot className="size-7" />
              </div>

              <h3 className="mt-5 text-lg font-semibold text-slate-900">
                Ask your documents anything
              </h3>

              <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
                Ask a question about your uploaded documents. DocSpace will
                retrieve relevant content and include source citations with
                its answer.
              </p>

              <p className="mt-4 text-xs text-slate-400">
                {workspaceId
                  ? `Searching in ${
                      workspaces.find((item) => item.id === workspaceId)?.name ??
                      'selected workspace'
                    }`
                  : 'Searching across all your accessible documents'}
              </p>
            </div>
          ) : (
            <div className="mx-auto max-w-3xl space-y-6">
              {messages.map((message) => (
                <MessageBubble
                  key={message.id}
                  message={message}
                  onOpenCitation={(citation) => void handleOpenCitation(citation)}
                />
              ))}

              {isSending && (
                <div className="flex items-start gap-3">
                  <div className="flex size-8 items-center justify-center rounded-full bg-slate-900 text-white">
                    <Bot className="size-4" />
                  </div>
                  <div data-stage={streamStage ?? 'starting'} className="min-w-0 max-w-[85%] rounded-2xl rounded-tl-sm border border-slate-200 bg-white px-4 py-3">
                    {streamingAnswer ? (
                      <p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-800">{streamingAnswer}</p>
                    ) : (
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <RefreshCw className="size-3.5 animate-spin" />
                        {streamStageMessage || 'Preparing your answer…'}
                      </div>
                    )}
                    {streamingAnswer && <p className="mt-2 text-[11px] text-slate-400">{streamStageMessage || 'Generating response…'}</p>}
                  </div>
                </div>
              )}

              <div ref={messageEndRef} />
            </div>
          )}
        </div>

        {/* Message composer */}
        <div className="border-t border-slate-200 bg-white px-4 py-4 sm:px-5">
          <form
            onSubmit={(event) => void handleSend(event)}
            className="mx-auto max-w-3xl"
          >
            <div className="rounded-xl border border-slate-300 bg-white shadow-xs transition focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-100">
              <textarea
                ref={textareaRef}
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                onKeyDown={handleComposerKeyDown}
                placeholder="Ask a question about your documents..."
                rows={2}
                maxLength={8000}
                disabled={isSending}
                aria-label="Your message"
                className="block max-h-40 min-h-14 w-full resize-y rounded-xl bg-transparent px-4 py-3 text-sm leading-6 text-slate-800 outline-none placeholder:text-slate-400 disabled:opacity-60"
              />

              <div className="flex items-center justify-between gap-3 px-3 pb-2.5">
                <p className="text-[11px] text-slate-400">
                  Enter to send · Shift + Enter for a new line
                </p>

                {isSending ? (
                  <button type="button" onClick={handleStopGeneration} className="inline-flex h-9 items-center gap-2 rounded-lg bg-red-600 px-3.5 text-xs font-medium text-white hover:bg-red-700">
                    <StopCircle className="size-3.5" /> Stop
                  </button>
                ) : (
                  <button type="submit" disabled={!question.trim()} className="inline-flex h-9 items-center gap-2 rounded-lg bg-indigo-600 px-3.5 text-xs font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40">
                    <Send className="size-3.5" /> Send
                  </button>
                )}
              </div>
            </div>

            <p className="mt-2 text-center text-[10px] text-slate-400">
              DocSpace AI answers using retrieved document content. Verify
              important information against the cited sources.
            </p>
          </form>
        </div>
      </section>

      {/* Open the document selected from an AI chat citation. */}
      {viewingCitation && (
        <DocumentViewer
          document={viewingCitation.document}
          initialPage={viewingCitation.page}
          onClose={() => setViewingCitation(null)}
          onDownload={(document) => void handleCitationDownload(document)}
        />
      )}
    </div>
  )
}

export default ChatPage
