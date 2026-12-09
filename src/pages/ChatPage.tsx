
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
  Trash2,
  User,
  X,
} from 'lucide-react'

// API functions communicate with our FastAPI backend.
// Keeping API calls in a separate file makes the UI easier to maintain.
import {
  createConversation,
  deleteConversation,
  getConversations,
  getMessages,
  renameConversation,
  sendChatMessage,
} from '../api/chat'

import { getWorkspaces } from '../api/workspaces'

import { ApiError } from '../api/errors'

// TypeScript interfaces define the structure of data received from the backend.
// They help us catch incorrect property names and data types during development.
import type {
  ChatMessage,
  Conversation,
  Citation,
} from '../types/chat'

import type { Workspace } from '../types/workspace'


// ------------------------------------------------------------
// 1. ERROR HANDLING
// ------------------------------------------------------------

// Converts different API and JavaScript errors into readable messages.
//
// For example:
// 403 = User does not have permission.
// 503 = AI service unavailable.
// 0   = Network or connection problem.
//
// This keeps technical backend errors from being displayed directly
// to users in an unfriendly format.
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


// ------------------------------------------------------------
// 2. DATE AND CONVERSATION HELPERS
// ------------------------------------------------------------

// Converts the backend timestamp into a readable local time.
// Invalid timestamps return an empty string instead of crashing the UI.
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


// Every conversation should have a visible title.
// If the backend returns an empty title, we display a fallback.
function conversationLabel(conversation: Conversation): string {
  return conversation.title?.trim() || 'New conversation'
}


// ------------------------------------------------------------
// 3. CITATION COMPONENT
// ------------------------------------------------------------

// Displays the document sources returned by the backend's RAG pipeline.
//
// RAG means Retrieval-Augmented Generation:
//
// 1. The user asks a question.
// 2. BGE-M3 converts the question into embeddings.
// 3. Qdrant retrieves relevant document chunks.
// 4. Ollama generates an answer using the retrieved content.
// 5. The backend returns citations with the answer.
//
// This component displays those citations to the user.
function CitationList({ citations }: { citations: Citation[] }) {
  // Do not render an empty citation section.
  if (citations.length === 0) {
    return null
  }

  return (
    <div className="mt-4 border-t border-slate-200 pt-3">
      <p className="mb-2 text-xs font-semibold text-slate-600">
        Sources used
      </p>

      <div className="flex flex-wrap gap-2">
        {citations.map((citation, index) => (
          <div
            key={`${citation.chunk_id}-${index}`}
            className="flex max-w-full items-start gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2"
            title={`Document: ${citation.filename}`}
          >
            <FileText className="mt-0.5 size-4 shrink-0 text-indigo-600" />

            <div className="min-w-0">
              <p className="max-w-64 truncate text-xs font-medium text-slate-800">
                {citation.filename}
              </p>

              <p className="mt-0.5 text-[11px] text-slate-500">
                {citation.page_start != null
                  ? citation.page_end != null &&
                    citation.page_end !== citation.page_start
                    ? `Pages ${citation.page_start}–${citation.page_end}`
                    : `Page ${citation.page_start}`
                  : `Chunk ${citation.chunk_index + 1}`}

                {citation.score != null
                  ? ` · Match ${(citation.score * 100).toFixed(1)}%`
                  : ''}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}


// ------------------------------------------------------------
// 4. MESSAGE COMPONENT
// ------------------------------------------------------------

// A reusable component for displaying one chat message.
//
// We use the same component for both user messages and AI messages.
// The role determines the alignment, background color and icon.
function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === 'user'

  return (
    <div
      className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
    >
      {/* Avatar changes depending on who sent the message. */}
      <div
        className={`flex size-8 shrink-0 items-center justify-center rounded-full ${
          isUser
            ? 'bg-indigo-600 text-white'
            : 'bg-slate-900 text-white'
        }`}
      >
        {isUser ? (
          <User className="size-4" />
        ) : (
          <Bot className="size-4" />
        )}
      </div>

      <div
        className={`min-w-0 max-w-[85%] ${
          isUser ? 'items-end' : 'items-start'
        }`}
      >
        <div
          className={`rounded-2xl px-4 py-3 ${
            isUser
              ? 'rounded-tr-sm bg-indigo-600 text-white'
              : 'rounded-tl-sm border border-slate-200 bg-white text-slate-800'
          }`}
        >
          {/* whitespace-pre-wrap preserves line breaks in messages. */}
          <p className="text-sm leading-7 whitespace-pre-wrap break-words">
            {message.content}
          </p>
        </div>

        <p
          className={`mt-1.5 text-[11px] text-slate-400 ${
            isUser ? 'text-right' : 'text-left'
          }`}
        >
          {isUser ? 'You' : 'DocSpace AI'}
          {message.created_at ? ` · ${formatTime(message.created_at)}` : ''}
        </p>

        {/* Citations belong to AI responses, not user messages. */}
        {!isUser && (
          <CitationList citations={message.citations ?? []} />
        )}
      </div>
    </div>
  )
}


// ------------------------------------------------------------
// 5. MAIN CHAT PAGE
// ------------------------------------------------------------

export function ChatPage() {

  // ----------------------------------------------------------
  // 5.1 REACT STATE
  // ----------------------------------------------------------

  // Conversation list received from PostgreSQL through the backend.
  const [conversations, setConversations] = useState<Conversation[]>([])

  // Workspaces are loaded from the existing workspace API.
  const [workspaces, setWorkspaces] = useState<Workspace[]>([])

  // ID of the conversation currently open in the chat window.
  const [activeConversationId, setActiveConversationId] =
    useState<string | null>(null)

  // Messages belonging to the active conversation.
  const [messages, setMessages] = useState<ChatMessage[]>([])

  // Selected workspace. Empty string means search across all accessible
  // workspaces, subject to backend authorization.
  const [workspaceId, setWorkspaceId] = useState('')

  // Current text entered into the message composer.
  const [question, setQuestion] = useState('')


  // ----------------------------------------------------------
  // 5.2 LOADING AND UI STATES
  // ----------------------------------------------------------

  const [isLoadingConversations, setIsLoadingConversations] =
    useState(true)

  const [isLoadingMessages, setIsLoadingMessages] =
    useState(false)

  const [isSending, setIsSending] = useState(false)

  const [isCreating, setIsCreating] = useState(false)

  // These states control conversation title editing.
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingTitle, setEditingTitle] = useState('')

  // Error messages are displayed in the chat interface.
  const [error, setError] = useState<string | null>(null)

  const [workspaceError, setWorkspaceError] = useState<string | null>(null)


  // ----------------------------------------------------------
  // 5.3 REFS
  // ----------------------------------------------------------

  // useRef stores a DOM element without causing a re-render.
  // We use it to scroll to the latest message.
  const messageEndRef = useRef<HTMLDivElement>(null)

  // This ref prevents an unnecessary history API call when we have
  // just created a conversation and are about to send its first message.
  //
  // It also prevents the history-loading effect from replacing our
  // current message state with an empty message list.
  const skipHistoryForIdRef = useRef<string | null>(null)

  // Reference to the textarea so we can return focus after sending.
  const textareaRef = useRef<HTMLTextAreaElement>(null)


  // ----------------------------------------------------------
  // 6. LOAD CONVERSATIONS
  // ----------------------------------------------------------

  // useCallback keeps the function reference stable between renders.
  // This is useful because the function is also used inside useEffect.
  const loadConversations = useCallback(async () => {

    setIsLoadingConversations(true)
    setError(null)

    try {
      // Fetch conversations belonging to the authenticated user.
      const result = await getConversations()

      setConversations(result)

      // Preserve the current selection if it still exists.
      // Otherwise, automatically select the most recent conversation.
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


  // ----------------------------------------------------------
  // 7. LOAD WORKSPACES
  // ----------------------------------------------------------

  const loadWorkspaceOptions = useCallback(async () => {

    try {
      // Workspaces are fetched from the existing backend API.
      const result = await getWorkspaces()

      setWorkspaces(result)
      setWorkspaceError(null)

    } catch (err) {
      setWorkspaceError(getErrorMessage(err))
    }

  }, [])


  // ----------------------------------------------------------
  // 8. INITIAL PAGE LOAD
  // ----------------------------------------------------------

  useEffect(() => {

    // Load the conversation sidebar and workspace dropdown
    // when the Chat page is first opened.
    void loadConversations()
    void loadWorkspaceOptions()

  }, [loadConversations, loadWorkspaceOptions])


  // ----------------------------------------------------------
  // 9. LOAD SELECTED CONVERSATION HISTORY
  // ----------------------------------------------------------

  useEffect(() => {

    // No selected conversation means there is no history to load.
    if (!activeConversationId) {
      setMessages([])
      setIsLoadingMessages(false)
      return
    }

    // When a conversation has just been created, avoid immediately
    // fetching its history before its first message is saved.
    if (skipHistoryForIdRef.current === activeConversationId) {
      skipHistoryForIdRef.current = null
      setMessages([])
      setIsLoadingMessages(false)
      return
    }

    // This flag prevents an old API response from updating the UI
    // after the user has selected a different conversation.
    let cancelled = false

    async function loadHistory() {

      setIsLoadingMessages(true)
      setError(null)

      try {
        // Fetch the selected conversation's messages.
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

    // React runs this cleanup when the selected conversation changes.
    return () => {
      cancelled = true
    }

  }, [activeConversationId])


  // ----------------------------------------------------------
  // 10. AUTO-SCROLL TO LATEST MESSAGE
  // ----------------------------------------------------------

  useEffect(() => {

    // Whenever messages change or the AI starts/stops responding,
    // scroll the conversation window to the latest content.
    messageEndRef.current?.scrollIntoView({
      behavior: 'smooth',
    })

  }, [messages, isSending, isLoadingMessages])


  // ----------------------------------------------------------
  // 11. CREATE A NEW CONVERSATION
  // ----------------------------------------------------------

  async function handleNewConversation() {

    // Do not allow another conversation to be created while
    // a request is already in progress.
    if (isSending || isCreating) {
      return
    }

    setIsCreating(true)
    setError(null)

    try {

      // Create a real conversation through the backend.
      // The backend stores it in PostgreSQL.
      const conversation = await createConversation({
        title: 'New conversation',
      })

      // Add the new conversation to the top of the sidebar.
      setConversations((current) => [
        conversation,
        ...current.filter((item) => item.id !== conversation.id),
      ])

      // Prevent the history effect from unnecessarily fetching
      // an empty conversation immediately after creation.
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


  // ----------------------------------------------------------
  // 12. RENAME A CONVERSATION
  // ----------------------------------------------------------

  async function handleRename(conversationId: string) {

    const title = editingTitle.trim()

    if (!title) {
      setError('Conversation title cannot be empty.')
      return
    }

    setError(null)

    try {

      // PATCH updates only the conversation title.
      const updated = await renameConversation(conversationId, {
        title,
      })

      // Update the sidebar without reloading the entire page.
      setConversations((current) =>
        current.map((item) =>
          item.id === conversationId ? updated : item,
        ),
      )

      setEditingId(null)
      setEditingTitle('')

    } catch (err) {

      setError(getErrorMessage(err))
    }
  }


  // ----------------------------------------------------------
  // 13. DELETE A CONVERSATION
  // ----------------------------------------------------------

  async function handleDelete(conversation: Conversation) {

    // Do not delete while an AI response or creation is in progress.
    if (isSending || isCreating) {
      return
    }

    // Confirm destructive actions with the user.
    const confirmed = window.confirm(
      `Delete "${conversationLabel(conversation)}" and all its messages? This cannot be undone.`,
    )

    if (!confirmed) {
      return
    }

    setError(null)

    try {

      // The backend handles deletion and authorization.
      await deleteConversation(conversation.id)

      // Remove the deleted conversation from the local sidebar.
      const remaining = conversations.filter(
        (item) => item.id !== conversation.id,
      )

      setConversations(remaining)

      // If the deleted conversation was active, select another one.
      if (activeConversationId === conversation.id) {

        const nextConversationId = remaining[0]?.id ?? null

        setActiveConversationId(nextConversationId)
        setMessages([])
      }

      // Clear title editing if the deleted conversation was being edited.
      if (editingId === conversation.id) {
        setEditingId(null)
        setEditingTitle('')
      }

    } catch (err) {

      setError(getErrorMessage(err))
    }
  }


  // ----------------------------------------------------------
  // 14. SEND A MESSAGE TO DOCSPACE AI
  // ----------------------------------------------------------

  async function handleSend(event?: FormEvent<HTMLFormElement>) {

    // Prevent the browser's default form submission and page reload.
    event?.preventDefault()

    const text = question.trim()

    // Do not send empty messages.
    // Do not send another message while a request or history load is active.
    if (!text || isSending || isLoadingMessages) {
      return
    }

    setQuestion('')
    setError(null)
    setIsSending(true)

    // Use the selected conversation if one exists.
    // Otherwise, we create a conversation before sending the message.
    let conversationId = activeConversationId

    // Temporary ID for the optimistic message.
    let optimisticMessageId: string | null = null

    try {

      // ------------------------------------------------------
      // 14.1 CREATE CONVERSATION IF REQUIRED
      // ------------------------------------------------------

      if (!conversationId) {

        const created = await createConversation({
          title: text.slice(0, 80),
        })

        conversationId = created.id

        // Avoid triggering a redundant empty history request.
        skipHistoryForIdRef.current = created.id

        setActiveConversationId(created.id)

        setConversations((current) => [
          created,
          ...current.filter((item) => item.id !== created.id),
        ])
      }


      // ------------------------------------------------------
      // 14.2 SHOW OPTIMISTIC USER MESSAGE
      // ------------------------------------------------------

      // Optimistic UI means we show the user's message immediately
      // instead of making them wait for the backend response.
      //
      // The temporary message will be replaced with the real
      // message returned by the backend.
      const now = new Date().toISOString()

      optimisticMessageId = `pending-${Date.now()}`

      const optimisticMessage: ChatMessage = {
        id: optimisticMessageId,
        conversation_id: conversationId,
        role: 'user',
        content: text,
        created_at: now,
        citations: [],
      }

      setMessages((current) => [
        ...current,
        optimisticMessage,
      ])


      // ------------------------------------------------------
      // 14.3 SEND REQUEST TO FASTAPI BACKEND
      // ------------------------------------------------------

      // The backend handles:
      // 1. User and conversation authorization.
      // 2. BGE-M3 query embedding generation.
      // 3. Qdrant vector retrieval.
      // 4. Ollama answer generation.
      // 5. Saving user and assistant messages.
      // 6. Returning source citations.
      //
      // The frontend does not generate embeddings or call Ollama directly.
      const response = await sendChatMessage(conversationId, {
        question: text,
        workspace_id: workspaceId || null,
        limit: 5,
      })


      // ------------------------------------------------------
      // 14.4 REPLACE TEMPORARY MESSAGE WITH API RESPONSE
      // ------------------------------------------------------

      // The backend returns both the saved user message and
      // the assistant response.
      //
      // Replace the optimistic message with the saved version.
      setMessages((current) => [
        ...current.filter(
          (item) => item.id !== optimisticMessageId,
        ),
        response.user_message,
        response.assistant_message,
      ])


      // ------------------------------------------------------
      // 14.5 UPDATE FIRST CONVERSATION TITLE
      // ------------------------------------------------------

      // If the conversation was originally called "New conversation",
      // rename it using the user's first question.
      const conversation = conversations.find(
        (item) => item.id === conversationId,
      )

      if (
        conversation &&
        (!conversation.title || conversation.title === 'New conversation')
      ) {

        try {

          const updated = await renameConversation(conversationId, {
            title: text.slice(0, 80),
          })

          setConversations((current) =>
            current.map((item) =>
              item.id === conversationId ? updated : item,
            ),
          )

        } catch {
          // The answer is already saved successfully.
          // A title update failure should not remove the answer.
          // The user can rename the conversation manually.
        }
      }


      // Refresh conversation information from the backend.
      // This keeps the sidebar synchronized with PostgreSQL.
      void loadConversations()

    } catch (err) {

      // If the API request fails, remove the temporary user message.
      if (optimisticMessageId) {
        setMessages((current) =>
          current.filter(
            (item) => item.id !== optimisticMessageId,
          ),
        )
      }

      // Restore the user's question so they can retry.
      setQuestion(text)

      setError(getErrorMessage(err))

    } finally {

      setIsSending(false)

      // Return focus to the message composer.
      textareaRef.current?.focus()
    }
  }


  // ----------------------------------------------------------
  // 15. KEYBOARD SHORTCUTS
  // ----------------------------------------------------------

  function handleComposerKeyDown(
    event: KeyboardEvent<HTMLTextAreaElement>,
  ) {

    // Enter sends the message.
    // Shift + Enter inserts a new line.
    if (event.key === 'Enter' && !event.shiftKey) {

      event.preventDefault()

      void handleSend()
    }
  }


  // Find the currently selected conversation.
  const activeConversation = conversations.find(
    (item) => item.id === activeConversationId,
  )


  // ----------------------------------------------------------
  // 16. CHAT PAGE UI
  // ----------------------------------------------------------

  return (
    <div className="flex h-[calc(100dvh-9rem)] min-h-[520px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">

      {/* ---------------------------------------------------- */}
      {/* LEFT SIDEBAR: CONVERSATIONS                          */}
      {/* ---------------------------------------------------- */}

      <aside className="flex w-64 shrink-0 flex-col border-r border-slate-200 bg-slate-50/70 max-md:w-16">

        {/* New conversation button */}
        <div className="border-b border-slate-200 p-3">

          <button
            type="button"
            onClick={() => void handleNewConversation()}
            disabled={isCreating || isSending}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3 text-sm font-medium text-white transition-colors hover:bg-indigo-700 disabled:opacity-50"
            title="Start a new conversation"
          >
            {isCreating ? (
              <RefreshCw className="size-4 animate-spin" />
            ) : (
              <Plus className="size-4" />
            )}

            <span className="max-md:hidden">
              New chat
            </span>
          </button>

        </div>


        {/* Conversation list */}
        <div className="flex-1 overflow-y-auto p-2">

          <div className="mb-2 flex items-center justify-between px-2 pt-2">

            <p className="text-[11px] font-semibold tracking-wide text-slate-400 uppercase max-md:hidden">
              Recent conversations
            </p>

            {/* Refresh conversations from the backend */}
            <button
              type="button"
              onClick={() => void loadConversations()}
              disabled={isLoadingConversations || isSending || isCreating}
              className="rounded-md p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700 disabled:opacity-40"
              aria-label="Refresh conversations"
              title="Refresh conversations"
            >
              <RefreshCw
                className={`size-3.5 ${
                  isLoadingConversations ? 'animate-spin' : ''
                }`}
              />
            </button>

          </div>


          {/* Loading state */}
          {isLoadingConversations ? (

            <div className="px-2 py-4 text-xs text-slate-400 max-md:hidden">
              Loading...
            </div>

          ) : conversations.length === 0 ? (

            // Empty state: no hard-coded or demo conversations.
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

                  {/* Conversation rename editor */}
                  {editingId === conversation.id ? (

                    <div className="flex items-center gap-1 p-1 max-md:hidden">

                      <input
                        value={editingTitle}
                        onChange={(event) =>
                          setEditingTitle(event.target.value)
                        }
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

                      {/* Selecting a conversation loads its saved messages. */}
                      <button
                        type="button"
                        onClick={() =>
                          setActiveConversationId(conversation.id)
                        }
                        disabled={isSending || isCreating}
                        className="flex min-w-0 flex-1 items-center gap-2 px-2 py-2.5 text-left disabled:cursor-not-allowed disabled:opacity-50"
                        title={conversationLabel(conversation)}
                      >

                        <MessageSquare className="size-4 shrink-0 text-slate-400" />

                        <span className="truncate text-xs font-medium text-slate-700 max-md:hidden">
                          {conversationLabel(conversation)}
                        </span>

                      </button>


                      {/* Rename and delete controls */}
                      <div className="mr-1 hidden items-center group-hover:flex">

                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(conversation.id)
                            setEditingTitle(
                              conversationLabel(conversation),
                            )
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


        {/* Sidebar footer */}
        <div className="border-t border-slate-200 p-3 max-md:hidden">

          <p className="text-[11px] leading-5 text-slate-400">
            Your conversations are saved to your DocSpace account.
          </p>

        </div>

      </aside>


      {/* ---------------------------------------------------- */}
      {/* RIGHT SIDE: CHAT WINDOW                              */}
      {/* ---------------------------------------------------- */}

      <section className="flex min-w-0 flex-1 flex-col">


        {/* -------------------------------------------------- */}
        {/* CHAT HEADER                                        */}
        {/* -------------------------------------------------- */}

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


          {/* ------------------------------------------------ */}
          {/* WORKSPACE FILTER                                 */}
          {/* ------------------------------------------------ */}

          <div className="flex min-w-0 items-center gap-2">

            <label
              htmlFor="chat-workspace"
              className="sr-only"
            >
              Search workspace
            </label>

            <div className="relative">

              <select
                id="chat-workspace"
                value={workspaceId}
                onChange={(event) =>
                  setWorkspaceId(event.target.value)
                }
                disabled={isSending}
                className="h-9 max-w-48 appearance-none rounded-lg border border-slate-200 bg-white py-1 pl-3 pr-8 text-xs text-slate-700 outline-none focus:border-indigo-500 disabled:opacity-50"
              >

                <option value="">
                  All workspaces
                </option>

                {workspaces.map((workspace) => (

                  <option
                    key={workspace.id}
                    value={workspace.id}
                  >
                    {workspace.name}
                  </option>

                ))}

              </select>

              <ChevronDown className="pointer-events-none absolute top-2.5 right-2 size-3.5 text-slate-400" />

            </div>

          </div>

        </header>


        {/* -------------------------------------------------- */}
        {/* ERROR MESSAGES                                     */}
        {/* -------------------------------------------------- */}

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


        {/* Workspace loading error is separate from chat errors. */}
        {workspaceError && (

          <div className="mx-4 mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 sm:mx-5">
            Workspace list could not be loaded: {workspaceError}
          </div>

        )}


        {/* -------------------------------------------------- */}
        {/* MESSAGE DISPLAY AREA                               */}
        {/* -------------------------------------------------- */}

        <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">


          {/* Loading previous messages */}
          {isLoadingMessages ? (

            <div className="flex h-full items-center justify-center text-sm text-slate-500">

              <RefreshCw className="mr-2 size-4 animate-spin" />

              Loading conversation...

            </div>

          ) : messages.length === 0 ? (

            // Welcome screen for an empty conversation.
            <div className="flex h-full flex-col items-center justify-center px-4 text-center">

              <div className="flex size-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                <Bot className="size-7" />
              </div>

              <h3 className="mt-5 text-lg font-semibold text-slate-900">
                Ask your documents anything
              </h3>

              <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
                Ask a question about your uploaded documents.
                DocSpace will retrieve relevant content and include
                source citations with its answer.
              </p>

              <p className="mt-4 text-xs text-slate-400">
                {workspaceId
                  ? `Searching in ${
                      workspaces.find(
                        (item) => item.id === workspaceId,
                      )?.name ?? 'selected workspace'
                    }`
                  : 'Searching across all your accessible documents'}
              </p>

            </div>

          ) : (

            // Actual conversation messages.
            <div className="mx-auto max-w-3xl space-y-6">

              {messages.map((message) => (

                <MessageBubble
                  key={message.id}
                  message={message}
                />

              ))}


              {/* AI thinking indicator */}
              {isSending && (

                <div className="flex items-start gap-3">

                  <div className="flex size-8 items-center justify-center rounded-full bg-slate-900 text-white">
                    <Bot className="size-4" />
                  </div>

                  <div className="rounded-2xl rounded-tl-sm border border-slate-200 bg-white px-4 py-3">

                    <div className="flex items-center gap-2 text-xs text-slate-500">

                      <RefreshCw className="size-3.5 animate-spin" />

                      Searching documents and generating an answer...

                    </div>

                  </div>

                </div>
              )}


              {/* Scroll target for the latest message */}
              <div ref={messageEndRef} />

            </div>
          )}

        </div>


        {/* -------------------------------------------------- */}
        {/* MESSAGE COMPOSER                                   */}
        {/* -------------------------------------------------- */}

        <div className="border-t border-slate-200 bg-white px-4 py-4 sm:px-5">

          <form
            onSubmit={(event) => void handleSend(event)}
            className="mx-auto max-w-3xl"
          >

            <div className="rounded-xl border border-slate-300 bg-white shadow-xs transition focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-100">

              {/* User question input */}
              <textarea
                ref={textareaRef}
                value={question}
                onChange={(event) =>
                  setQuestion(event.target.value)
                }
                onKeyDown={handleComposerKeyDown}
                placeholder="Ask a question about your documents..."
                rows={2}
                maxLength={8000}
                disabled={isSending}
                aria-label="Your message"
                className="block max-h-40 min-h-14 w-full resize-y rounded-xl bg-transparent px-4 py-3 text-sm leading-6 text-slate-800 outline-none placeholder:text-slate-400 disabled:opacity-60"
              />


              {/* Composer controls */}
              <div className="flex items-center justify-between gap-3 px-3 pb-2.5">

                <p className="text-[11px] text-slate-400">
                  Enter to send · Shift + Enter for a new line
                </p>

                <button
                  type="submit"
                  disabled={!question.trim() || isSending}
                  className="inline-flex h-9 items-center gap-2 rounded-lg bg-indigo-600 px-3.5 text-xs font-medium text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
                >

                  {isSending ? (
                    <RefreshCw className="size-3.5 animate-spin" />
                  ) : (
                    <Send className="size-3.5" />
                  )}

                  {isSending ? 'Thinking...' : 'Send'}

                </button>

              </div>

            </div>


            {/* Inform users that answers are generated from retrieved sources. */}
            <p className="mt-2 text-center text-[10px] text-slate-400">
              DocSpace AI answers using retrieved document content.
              Verify important information against the cited sources.
            </p>

          </form>

        </div>

      </section>

    </div>
  )
}

export default ChatPage
