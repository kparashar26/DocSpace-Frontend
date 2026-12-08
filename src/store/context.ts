import { createContext, useContext } from 'react'

export interface DocItem {
  id: string
  name: string
  type: string
  size: number
  uploadedAt: number
  /** Plain text of .txt files (and demo documents), used by the AI assistant. */
  content?: string
  /** Seed/demo document: has no real file, downloads as a .txt file. */
  sample?: boolean
}

export interface Message {
  role: 'user' | 'assistant'
  content: string
  at?: number
  /** Name of the document an assistant answer came from. */
  source?: string
}

export interface Conversation {
  id: string
  title: string
  updatedAt: number
  messages: Message[]
  /** false = from the server's list; messages are fetched when the chat is opened. */
  messagesLoaded?: boolean
}

export interface Profile {
  name: string
  email: string
  /** Small image as a data URL. */
  avatar?: string
}

export type Theme = 'light' | 'dark' | 'system'

export interface Prefs {
  notifications: boolean
  emailUpdates: boolean
  theme: Theme
}

export interface Notice {
  id: string
  text: string
  at: number
  read: boolean
}

export interface DocFile {
  blob: Blob | null
  filename: string
  /** Text fallback when there is no real file (demo docs). */
  text?: string
}

export interface AppState {
  // documents
  documents: DocItem[]
  documentsLoading: boolean
  documentsError: string | null
  reloadDocuments: () => void
  addDocument: (file: File) => Promise<DocItem>
  deleteDocuments: (ids: string[]) => Promise<void>
  downloadDocument: (doc: DocItem) => Promise<void>
  loadDocumentFile: (doc: DocItem) => Promise<DocFile>

  // chat
  conversations: Conversation[]
  conversationsLoading: boolean
  conversationsError: string | null
  reloadConversations: () => void
  isTyping: boolean
  /** Sends a message; resolves with the id of the conversation it went into (null on failure). */
  sendMessage: (text: string, chatId: string | null) => Promise<string | null>
  /** Fetches a conversation's messages if they haven't been loaded yet. */
  openConversation: (id: string) => Promise<void>
  deleteConversation: (id: string) => Promise<void>

  // profile / prefs
  profile: Profile
  updateProfile: (p: Profile) => void
  prefs: Prefs
  updatePrefs: (patch: Partial<Prefs>) => void
  isDark: boolean

  // notifications + toast
  notices: Notice[]
  markAllRead: () => void
  clearNotices: () => void
  toast: (msg: string) => void
  toastMsg: string | null
}

export const AppContext = createContext<AppState | null>(null)

export function useApp(): AppState {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>')
  return ctx
}