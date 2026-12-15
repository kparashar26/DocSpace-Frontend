export type ChatRole = 'user' | 'assistant'

export interface Conversation {
  id: string
  user_id: string
  document_id: string | null
  title: string | null
  created_at: string
  updated_at: string
}

export interface ConversationCreateRequest {
  document_id?: string | null
  title?: string | null
}

export interface ConversationRenameRequest {
  title: string
}

export interface Citation {
  chunk_id: string
  document_id: string
  filename: string
  chunk_index: number
  page_start: number | null
  page_end: number | null
  score: number | null
}

export interface ChatMessage {
  id: string
  conversation_id: string
  role: ChatRole
  content: string
  created_at: string
  citations: Citation[]
}

export interface MessageRequest {
  question: string
  workspace_id?: string | null
  limit?: number
}

export interface ChatResponse {
  user_message: ChatMessage
  assistant_message: ChatMessage
}

export type ChatStreamStage = 'retrieving' | 'sources' | 'analyzing' | 'generating' | 'finalizing'
export interface ChatStreamStageEvent { stage: ChatStreamStage; message: string; source_count?: number }
export interface ChatStreamStartEvent { user_message: ChatMessage }
export interface ChatStreamCompleteEvent { user_message: ChatMessage; assistant_message: ChatMessage }
export interface ChatStreamCallbacks {
  onStart: (event: ChatStreamStartEvent) => void
  onStage: (event: ChatStreamStageEvent) => void
  onToken: (text: string) => void
  onComplete: (event: ChatStreamCompleteEvent) => void
  onCancelled?: (detail?: string) => void
}