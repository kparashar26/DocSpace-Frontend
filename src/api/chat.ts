import { http, tokenStore, USE_DEMO } from './http'
import type { ApiConversation, ApiMessage, ChatResponse } from './types'
import type { Conversation, Message } from '../store/context'
import { GREETING, SEED_CHATS } from '../lib/seed'
import { answerFromDocuments } from '../lib/assistant'
import { documentsApi } from './documents'

/**
 * Everything the UI needs from the backend for chat.
 * AppProvider only talks to this interface, so switching demo -> real
 * is just VITE_USE_DEMO_API=false in .env.
 */
export interface ChatApi {
  /** Conversation list. The real backend returns no messages here (messagesLoaded: false). */
  listConversations(): Promise<Conversation[]>
  getMessages(conversationId: string): Promise<Message[]>
  createConversation(title: string): Promise<Conversation>
  /** Sends a question; resolves with the saved user message and the assistant's answer. */
  sendMessage(
    conversationId: string,
    question: string,
  ): Promise<{ user: Message; assistant: Message }>
  deleteConversation(conversationId: string): Promise<void>
}

// =====================================================================
// REAL BACKEND  (all endpoints below already exist in your FastAPI app)
// =====================================================================
const toMessage = (m: ApiMessage): Message => {
  const files = [...new Set(m.citations.map((c) => c.filename))]
  return {
    role: m.role,
    content: m.content,
    at: new Date(m.created_at).getTime(),
    source: files.length > 0 ? files.join(', ') : undefined,
  }
}

const toConversation = (c: ApiConversation): Conversation => ({
  id: c.id,
  title: c.title?.trim() || 'New conversation',
  updatedAt: new Date(c.updated_at).getTime(),
  messages: [],
  messagesLoaded: false,
})

const realChat: ChatApi = {
  // GET /chat/conversations
  async listConversations() {
    const { data } = await http.get<ApiConversation[]>('/chat/conversations')
    return data.map(toConversation)
  },

  // GET /chat/conversations/{id}/messages
  async getMessages(id) {
    const { data } = await http.get<ApiMessage[]>(`/chat/conversations/${id}/messages`)
    const sorted = [...data].sort((a, b) => a.created_at.localeCompare(b.created_at))
    return [GREETING, ...sorted.map(toMessage)]
  },

  // POST /chat/conversations
  async createConversation(title) {
    const { data } = await http.post<ApiConversation>('/chat/conversations', { title })
    return { ...toConversation(data), messages: [GREETING], messagesLoaded: true }
  },

  // POST /chat/conversations/{id}/messages
  async sendMessage(id, question) {
    // The backend retrieves chunks and runs the LLM before replying, so allow a long timeout.
    const { data } = await http.post<ChatResponse>(
      `/chat/conversations/${id}/messages`,
      { question },
      { timeout: 200_000 },
    )
    return { user: toMessage(data.user_message), assistant: toMessage(data.assistant_message) }
  },

  // DELETE /chat/conversations/{id}
  async deleteConversation(id) {
    await http.delete(`/chat/conversations/${id}`)
  },
}

// =====================================================================
// DEMO (no backend): conversations in localStorage, answered by the local
// keyword search. Stored per user, so every demo account has its own chats.
// =====================================================================
const delay = (ms = 300) => new Promise((r) => setTimeout(r, ms))
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36)

const storageKey = () =>
  `docspace.demo.${tokenStore.get()?.replace('demo-token-', '') ?? 'anon'}.chats`

function readChats(): Conversation[] {
  try {
    const raw = localStorage.getItem(storageKey())
    if (raw) return JSON.parse(raw) as Conversation[]
  } catch {
    /* fall through to the seed data */
  }
  return SEED_CHATS
}

function writeChats(chats: Conversation[]) {
  try {
    localStorage.setItem(storageKey(), JSON.stringify(chats))
  } catch {
    /* storage full: keep working for this session only */
  }
}

const demoChat: ChatApi = {
  async listConversations() {
    await delay()
    return readChats()
  },

  async getMessages(id) {
    await delay(150)
    return readChats().find((c) => c.id === id)?.messages ?? [GREETING]
  },

  async createConversation(title) {
    await delay(150)
    const chat: Conversation = {
      id: uid(),
      title,
      updatedAt: Date.now(),
      messages: [GREETING],
    }
    writeChats([chat, ...readChats()])
    return chat
  },

  async sendMessage(id, question) {
    await delay(700)
    const docs = await documentsApi.list()
    const reply = answerFromDocuments(question, docs)
    const user: Message = { role: 'user', content: question, at: Date.now() }
    const assistant: Message = {
      role: 'assistant',
      content: reply.text,
      source: reply.source,
      at: Date.now(),
    }
    writeChats(
      readChats().map((c) =>
        c.id === id
          ? { ...c, updatedAt: Date.now(), messages: [...c.messages, user, assistant] }
          : c,
      ),
    )
    return { user, assistant }
  },

  async deleteConversation(id) {
    await delay(200)
    writeChats(readChats().filter((c) => c.id !== id))
  },
}

export const chatApi: ChatApi = USE_DEMO ? demoChat : realChat