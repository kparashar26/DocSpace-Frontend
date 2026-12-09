export type DocumentStatus = 'pending' | 'processing' | 'ready' | 'failed'

export type DocumentSourceType = 'upload' | 'google_drive'

export interface DocumentItem {
  id: string
  filename: string
  workspace_id: string | null
  source_type: DocumentSourceType
  mime_type: string
  file_size_bytes: number | null
  page_count: number | null
  status: DocumentStatus
  created_at: string
}

export interface DocumentUploadResponse {
  message: string
  document: DocumentItem
}

export interface DocumentListParams {
  page?: number
  page_size?: number
  search?: string
  status?: DocumentStatus
  workspace_id?: string
}
