
import { apiClient, API_BASE_URL } from './client'
import { emitUnauthorizedEvent, tokenStorage } from '../lib/storage'
import type {
  ChatMessage,
  ChatResponse,
  Conversation,
  ConversationCreateRequest,
  ConversationRenameRequest,
  MessageRequest,
} from '../types/chat'

export type ChatStreamEvent =
  | { event: 'start'; data: { user_message: ChatMessage } }
  | { event: 'stage'; data: { stage: string; message: string; source_count?: number } }
  | { event: 'token'; data: { text: string } }
  | { event: 'finalizing'; data: { message?: string } }
  | { event: 'complete'; data: ChatResponse }
  | { event: 'error'; data: { detail?: string } }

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

/**
 * Consume the backend's authenticated Server-Sent Events chat endpoint.
 *
 * The backend is responsible for sanitizing generated text before emitting
 * token events. This function only forwards those received events to the UI.
 */
export async function streamChatMessage(
  conversationId: string,
  payload: MessageRequest,
  onEvent: (event: ChatStreamEvent) => void,
): Promise<ChatResponse> {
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
    },
  )

  if (!response.ok) {
    if (response.status === 401) {
      tokenStorage.clearToken()
      emitUnauthorizedEvent()
    }

    let detail = `Chat request failed (${response.status}).`

    try {
      const body = await response.json()
      if (typeof body?.detail === 'string') {
        detail = body.detail
      }
    } catch {
      // Keep the HTTP status message when the response is not JSON.
    }

    throw new Error(detail)
  }

  if (!response.body) {
    throw new Error('The server did not provide a streaming response.')
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let completedResponse: ChatResponse | null = null

  function dispatchEvent(block: string) {
    let eventName = 'message'
    const dataLines: string[] = []

    for (const line of block.split(/\r?\n/)) {
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim()
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trimStart())
      }
    }

    if (dataLines.length === 0) return

    const rawData = dataLines.join('\n')

    let data: unknown
    try {
      data = JSON.parse(rawData)
    } catch {
      throw new Error('The server sent an invalid streaming event.')
    }

    if (eventName === 'error') {
      const errorData = data as { detail?: string }
      throw new Error(
        errorData.detail || 'The AI response was interrupted.',
      )
    }

    if (
      eventName === 'start' ||
      eventName === 'stage' ||
      eventName === 'token' ||
      eventName === 'finalizing'
    ) {
      onEvent({
        event: eventName,
        data,
      } as ChatStreamEvent)
      return
    }

    if (eventName === 'complete') {
      completedResponse = data as ChatResponse
      onEvent({
        event: 'complete',
        data: completedResponse,
      })
    }
  }

  try {
    while (true) {
      const { value, done } = await reader.read()

      if (done) break

      buffer += decoder.decode(value, { stream: true })

      // Process complete SSE event blocks. Support both LF and CRLF.
      let boundaryIndex: number

      while ((boundaryIndex = buffer.search(/\r?\n\r?\n/)) !== -1) {
        const block = buffer.slice(0, boundaryIndex)
        const separator = buffer.match(/\r?\n\r?\n/)
        buffer = buffer.slice(
          boundaryIndex + (separator?.[0].length ?? 2),
        )

        if (block.trim()) {
          dispatchEvent(block)
        }
      }
    }

    buffer += decoder.decode()

    if (buffer.trim()) {
      dispatchEvent(buffer)
    }
  } finally {
    reader.releaseLock()
  }

  if (!completedResponse) {
    throw new Error(
      'The streaming connection ended before the answer was completed.',
    )
  }

  return completedResponse
}

/**
 * Retained for any existing non-streaming callers.
 */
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
