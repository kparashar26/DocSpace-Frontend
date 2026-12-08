import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  AppContext,
  type AppState,
  type Conversation,
  type Message,
  type DocFile,
  type DocItem,
  type Notice,
  type Prefs,
  type Profile,
} from './context'
import { GREETING } from '../lib/seed'
import { uid } from '../lib/format'
import { usePersisted } from '../lib/usePersisted'
import { useAuth } from '../auth/AuthContext'
import { documentsApi } from '../api/documents'
import { chatApi } from '../api/chat'
import { errorMessage } from '../api/http'

const DEFAULT_PREFS: Prefs = { notifications: true, emailUpdates: false, theme: 'system' }
// Stable module-level timestamp avoids calling an impure clock API during render.
const INITIAL_NOTICE_AT = Date.now()

export default function AppProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth()
  // Every user gets their own storage keys, so data never leaks between accounts.
  const ns = `docspace.${session?.id ?? 'anon'}`

  // Documents come from the API (demo or real), not from localStorage directly.
  const [documents, setDocuments] = useState<DocItem[]>([])
  const [documentsLoading, setDocumentsLoading] = useState(true)
  const [documentsError, setDocumentsError] = useState<string | null>(null)
  const [reloadTick, setReloadTick] = useState(0)

  // Conversations come from the API (demo or real), not from localStorage directly.
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [conversationsLoading, setConversationsLoading] = useState(true)
  const [conversationsError, setConversationsError] = useState<string | null>(null)
  const [chatReloadTick, setChatReloadTick] = useState(0)
  const [profile, setProfile] = usePersisted<Profile>(`${ns}.profile`, {
    name: session?.name ?? '',
    email: session?.email ?? '',
  })
  const [prefs, setPrefs] = usePersisted<Prefs>(`${ns}.prefs`, DEFAULT_PREFS)
  const [notices, setNotices] = usePersisted<Notice[]>(`${ns}.notices`, [
    {
      id: 'n0',
      text: 'Welcome to DocSpace! Upload a document to get started.',
      at: INITIAL_NOTICE_AT,
      read: false,
    },
  ])

  const [isTyping, setIsTyping] = useState(false)
  const [toastMsg, setToastMsg] = useState<string | null>(null)
  const [systemDark, setSystemDark] = useState(
    () => window.matchMedia('(prefers-color-scheme: dark)').matches,
  )

  const toastTimer = useRef<number | undefined>(undefined)
  const documentsRef = useRef(documents)
  useEffect(() => {
    documentsRef.current = documents
  }, [documents])
  const conversationsRef = useRef(conversations)
  useEffect(() => {
    conversationsRef.current = conversations
  }, [conversations])
  const sendingRef = useRef(false)
  const loadingChats = useRef(new Set<string>())

  // ---------- theme ----------
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const isDark = prefs.theme === 'dark' || (prefs.theme === 'system' && systemDark)
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark)
  }, [isDark])

  // ---------- toast + notices ----------
  const toast = useCallback((msg: string) => {
    setToastMsg(msg)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToastMsg(null), 2800)
  }, [])

  const addNotice = useCallback(
    (text: string) => {
      if (!prefs.notifications) return
      setNotices((prev) => [{ id: uid(), text, at: Date.now(), read: false }, ...prev].slice(0, 30))
    },
    [prefs.notifications, setNotices],
  )

  const markAllRead = useCallback(
    () => setNotices((prev) => prev.map((n) => ({ ...n, read: true }))),
    [setNotices],
  )
  const clearNotices = useCallback(() => setNotices([]), [setNotices])

  // ---------- documents ----------
  // Load the list on mount, and again whenever reloadDocuments() is called.
  useEffect(() => {
    let cancelled = false
    documentsApi
      .list()
      .then(
        (list) => {
          if (cancelled) return
          setDocuments(list)
          setDocumentsError(null)
        },
        (err) => {
          if (!cancelled) setDocumentsError(errorMessage(err, 'Could not load your documents.'))
        },
      )
      .finally(() => {
        if (!cancelled) setDocumentsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [reloadTick])

  const reloadDocuments = useCallback(() => {
    setDocumentsLoading(true)
    setDocumentsError(null)
    setReloadTick((t) => t + 1)
  }, [])

  const addDocument = useCallback(
    async (file: File) => {
      try {
        const doc = await documentsApi.upload(file)
        setDocuments((prev) => [doc, ...prev])
        addNotice(`"${file.name}" was uploaded.`)
        return doc
      } catch (err) {
        // Show the server's reason (wrong type, too large, ...) then let the Upload page mark it failed.
        toast(`"${file.name}": ${errorMessage(err, 'Upload failed. Please try again.')}`)
        throw err
      }
    },
    [addNotice, toast],
  )

  const deleteDocuments = useCallback(
    async (ids: string[]) => {
      const removed = documentsRef.current.filter((d) => ids.includes(d.id))
      if (removed.length === 0) return
      try {
        await documentsApi.remove(ids)
      } catch (err) {
        toast(errorMessage(err, 'Could not delete. Please try again.'))
        return
      }
      setDocuments((prev) => prev.filter((d) => !ids.includes(d.id)))
      const label = removed.length === 1 ? `"${removed[0].name}"` : `${removed.length} documents`
      toast(`Deleted ${label}`)
      addNotice(`${label} ${removed.length === 1 ? 'was' : 'were'} deleted.`)
    },
    [addNotice, toast],
  )

  const loadDocumentFile = useCallback(async (doc: DocItem): Promise<DocFile> => {
    try {
      return await documentsApi.getFile(doc)
    } catch {
      return { blob: null, filename: doc.name, text: `"${doc.name}" could not be loaded.` }
    }
  }, [])

  const downloadDocument = useCallback(
    async (doc: DocItem) => {
      let file: DocFile
      try {
        file = await documentsApi.getFile(doc)
      } catch (err) {
        toast(errorMessage(err, 'Could not download this document.'))
        return
      }
      const blob = file.blob ?? new Blob([file.text ?? ''], { type: 'text/plain' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = file.filename
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      toast(`Downloading "${file.filename}"`)
    },
    [toast],
  )

  // ---------- chat ----------
  // Load the conversation list on mount, and again whenever reloadConversations() is called.
  useEffect(() => {
    let cancelled = false
    chatApi
      .listConversations()
      .then(
        (list) => {
          if (cancelled) return
          // Keep anything already loaded or created locally while the list was loading.
          setConversations((prev) => {
            const known = new Map(prev.map((c) => [c.id, c]))
            const ids = new Set(list.map((c) => c.id))
            return [...prev.filter((c) => !ids.has(c.id)), ...list.map((c) => known.get(c.id) ?? c)]
          })
          setConversationsError(null)
        },
        (err) => {
          if (!cancelled)
            setConversationsError(errorMessage(err, 'Could not load your conversations.'))
        },
      )
      .finally(() => {
        if (!cancelled) setConversationsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [chatReloadTick])

  const reloadConversations = useCallback(() => {
    setConversationsLoading(true)
    setConversationsError(null)
    setChatReloadTick((t) => t + 1)
  }, [])

  const openConversation = useCallback(
    async (id: string) => {
      const chat = conversationsRef.current.find((c) => c.id === id)
      if (!chat || chat.messagesLoaded !== false || loadingChats.current.has(id)) return
      loadingChats.current.add(id)
      try {
        const messages = await chatApi.getMessages(id)
        setConversations((prev) =>
          prev.map((c) => (c.id === id ? { ...c, messages, messagesLoaded: true } : c)),
        )
      } catch (err) {
        toast(errorMessage(err, 'Could not load this conversation.'))
      } finally {
        loadingChats.current.delete(id)
      }
    },
    [toast],
  )

  const addAssistant = useCallback((convId: string, message: Message) => {
    setConversations((prev) =>
      prev.map((c) =>
        c.id === convId
          ? { ...c, updatedAt: Date.now(), messages: [...c.messages, message] }
          : c,
      ),
    )
  }, [])

  const sendMessage = useCallback(
    async (text: string, chatId: string | null) => {
      const content = text.trim()
      if (!content || sendingRef.current) return null
      sendingRef.current = true
      setIsTyping(true)

      const userMsg: Message = { role: 'user', content, at: Date.now() }
      let id = chatId && conversationsRef.current.some((c) => c.id === chatId) ? chatId : null

      try {
        if (!id) {
          // New chat: create it on the server first so we have its real id.
          const title = content.length > 40 ? content.slice(0, 40) + '…' : content
          const created = await chatApi.createConversation(title)
          id = created.id
          setConversations((prev) => [
            { ...created, messages: [GREETING, userMsg], messagesLoaded: true },
            ...prev,
          ])
        } else {
          const existing = id
          setConversations((prev) =>
            prev.map((c) =>
              c.id === existing
                ? { ...c, updatedAt: Date.now(), messages: [...c.messages, userMsg] }
                : c,
            ),
          )
        }
      } catch (err) {
        toast(errorMessage(err, 'Could not start the conversation. Please try again.'))
        sendingRef.current = false
        setIsTyping(false)
        return null
      }

      const convId = id as string
      // Not awaited: the page can navigate to the chat while the answer is being generated.
      void chatApi
        .sendMessage(convId, content)
        .then(
          ({ assistant }) => addAssistant(convId, assistant),
          (err) =>
            addAssistant(convId, {
              role: 'assistant',
              content: errorMessage(err, "Sorry, I couldn't get an answer. Please try again."),
              at: Date.now(),
            }),
        )
        .finally(() => {
          sendingRef.current = false
          setIsTyping(false)
        })

      return convId
    },
    [addAssistant, toast],
  )

  const deleteConversation = useCallback(
    async (id: string) => {
      try {
        await chatApi.deleteConversation(id)
      } catch (err) {
        toast(errorMessage(err, 'Could not delete this conversation. Please try again.'))
        return
      }
      setConversations((prev) => prev.filter((c) => c.id !== id))
      toast('Conversation deleted')
    },
    [toast],
  )

  // ---------- profile / prefs ----------
  const updateProfile = useCallback(
    (p: Profile) => {
      setProfile(p)
      toast('Profile updated')
    },
    [setProfile, toast],
  )

  const updatePrefs = useCallback(
    (patch: Partial<Prefs>) => setPrefs((prev) => ({ ...prev, ...patch })),
    [setPrefs],
  )

  // Memoised so consumers only re-render when something they could read actually changed.
  const value = useMemo<AppState>(
    () => ({
      documents,
      documentsLoading,
      documentsError,
      reloadDocuments,
      addDocument,
      deleteDocuments,
      downloadDocument,
      loadDocumentFile,
      conversations,
      conversationsLoading,
      conversationsError,
      reloadConversations,
      isTyping,
      sendMessage,
      openConversation,
      deleteConversation,
      profile,
      updateProfile,
      prefs,
      updatePrefs,
      isDark,
      notices,
      markAllRead,
      clearNotices,
      toast,
      toastMsg,
    }),
    [
      documents,
      documentsLoading,
      documentsError,
      reloadDocuments,
      addDocument,
      deleteDocuments,
      downloadDocument,
      loadDocumentFile,
      conversations,
      conversationsLoading,
      conversationsError,
      reloadConversations,
      isTyping,
      sendMessage,
      openConversation,
      deleteConversation,
      profile,
      updateProfile,
      prefs,
      updatePrefs,
      isDark,
      notices,
      markAllRead,
      clearNotices,
      toast,
      toastMsg,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}