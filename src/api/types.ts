export type ApiRole = string // backend sends role.name

export interface ApiUser {
  id: string
  name: string
  email: string
  role: ApiRole
}

export interface TokenResponse {
  access_token: string
  token_type: 'bearer'
  user: ApiUser
}

export interface ApiDocument {
  id: string
  filename: string
  workspace_id?: string | null
  source_type?: string
  mime_type: string
  file_size_bytes: number | null
  page_count: number | null
  /** pending | processing | ready | failed */
  status: string
  created_at: string
}

/** What POST /documents/upload returns. */
export interface UploadResponse {
  message: string
  document: ApiDocument
}

export interface ApiCitation {
  chunk_id: string
  document_id: string
  filename: string
  chunk_index: number
  page_start?: number | null
  page_end?: number | null
  score?: number | null
}

export interface ApiConversation {
  id: string
  user_id: string
  document_id: string | null
  title: string | null
  created_at: string
  updated_at: string
}

export interface ApiMessage {
  id: string
  conversation_id: string
  role: 'user' | 'assistant'
  content: string
  created_at: string
  citations: ApiCitation[]
}

export interface ChatResponse {
  user_message: ApiMessage
  assistant_message: ApiMessage
}