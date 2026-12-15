
import { apiClient, API_BASE_URL } from './client'
import { emitUnauthorizedEvent, tokenStorage } from '../lib/storage'
import type {
  ChatMessage,
  ChatResponse,
  Conversation,
  ConversationCreateRequest,
  ConversationRenameRequest,
  MessageRequest,
  ChatStreamCallbacks,
} from '../types/chat'

export async function getConversations(): Promise<Conversation[]> {
  const response = await apiClient.get<Conversation[]>('/chat/conversations')
  return response.data
}

export async function createConversation(
  payload: ConversationCreateRequest = {},
): Promise<Conversation> {
  const response = await apiClient.post<Conversation>(
    '/chat/conversations',
    payload,
  )
  return response.data
}

export async function getConversation(
  conversationId: string,
): Promise<Conversation> {
  const response = await apiClient.get<Conversation>(
    `/chat/conversations/${conversationId}`,
  )
  return response.data
}

export async function renameConversation(
  conversationId: string,
  payload: ConversationRenameRequest,
): Promise<Conversation> {
  const response = await apiClient.patch<Conversation>(
    `/chat/conversations/${conversationId}`,
    payload,
  )
  return response.data
}

export async function deleteConversation(
  conversationId: string,
): Promise<void> {
  await apiClient.delete(`/chat/conversations/${conversationId}`)
}

export async function getMessages(
  conversationId: string,
): Promise<ChatMessage[]> {
  const response = await apiClient.get<ChatMessage[]>(
    `/chat/conversations/${conversationId}/messages`,
  )
  return response.data
}

export async function sendChatMessage(
  conversationId: string,
  payload: MessageRequest,
): Promise<ChatResponse> {
  const response = await apiClient.post<ChatResponse>(
    `/chat/conversations/${conversationId}/messages`,
    payload,
    { timeout: 180_000 },
  )
  return response.data
}


/**
 * Authenticated POST + SSE client. Native EventSource does not support
 * POST bodies or Authorization headers; this reader also supports abort.
 */
export async function streamChatMessage(
  conversationId: string,
  payload: MessageRequest,
  callbacks: ChatStreamCallbacks,
  signal: AbortSignal,
): Promise<void> {
  const token = tokenStorage.getToken()
  const response = await fetch(
    `${API_BASE_URL}/chat/conversations/${conversationId}/messages/stream`,
    {
      method: 'POST',
      headers: {
        Accept: 'text/event-stream',
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(payload),
      signal,
    },
  )

  if (response.status === 401 && tokenStorage.getToken()) {
    tokenStorage.clearToken()
    emitUnauthorizedEvent()
  }

  if (!response.ok) {
    let detail = `Chat request failed (HTTP ${response.status}).`
    try {
      const body = await response.json() as { detail?: string }
      if (body.detail) detail = body.detail
    } catch {
      // Retain the HTTP status message for non-JSON errors.
    }
    throw new Error(detail)
  }

  if (!response.body) {
    throw new Error('The browser could not read the chat response stream.')
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let completed = false

  const dispatch = (block: string) => {
    let eventName = 'message'
    const dataLines: string[] = []
    for (const line of block.split(/\\r?\\n/)) {
      if (line.startsWith('event:')) eventName = line.slice(6).trim()
      else if (line.startsWith('data:')) dataLines.push(line.slice(5).trimStart())
    }
    if (!dataLines.length) return

    let data: Record<string, unknown>
    try {
      data = JSON.parse(dataLines.join('\\n')) as Record<string, unknown>
    } catch {
      throw new Error('The server sent an invalid chat event.')
    }

    switch (eventName) {
      case 'start':
        callbacks.onStart(data as unknown as Parameters<ChatStreamCallbacks['onStart']>[0])
        break
      case 'stage':
        callbacks.onStage(data as unknown as Parameters<ChatStreamCallbacks['onStage']>[0])
        break
      case 'token':
        if (typeof data.text === 'string') callbacks.onToken(data.text)
        break
      case 'complete':
        callbacks.onComplete(data as unknown as Parameters<ChatStreamCallbacks['onComplete']>[0])
        completed = true
        break
      case 'cancelled':
        callbacks.onCancelled?.(typeof data.detail === 'string' ? data.detail : undefined)
        break
      case 'error':
        throw new Error(typeof data.detail === 'string' ? data.detail : 'The AI response failed.')
      default:
        break
    }
  }

  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const blocks = buffer.split(/\\r?\\n\\r?\\n/)
      buffer = blocks.pop() ?? ''
      for (const block of blocks) if (block.trim()) dispatch(block)
    }
    buffer += decoder.decode()
    if (buffer.trim()) dispatch(buffer)
    if (!completed && !signal.aborted) {
      throw new Error('The chat stream ended before the answer was saved.')
    }
  } finally {
    if (signal.aborted) await reader.cancel().catch(() => undefined)
    reader.releaseLock()
  }
}
