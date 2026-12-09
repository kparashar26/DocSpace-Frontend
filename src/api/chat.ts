
import { apiClient } from './client'
import type {
  ChatMessage,
  ChatResponse,
  Conversation,
  ConversationCreateRequest,
  ConversationRenameRequest,
  MessageRequest,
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
