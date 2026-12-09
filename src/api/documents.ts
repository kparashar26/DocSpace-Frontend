
import { apiClient } from './client'
import { getWorkspaces } from './workspaces'
import type {
  DocumentItem,
  DocumentListParams,
  DocumentUploadResponse,
} from '../types/document'
import type { Workspace } from '../types/workspace'

export type WorkspaceOption = Workspace

export { getWorkspaces }

export async function getDocuments(
  params: DocumentListParams = {},
): Promise<DocumentItem[]> {
  const response = await apiClient.get<DocumentItem[]>('/documents', {
    params,
  })

  return response.data
}

export async function getDocument(
  documentId: string,
): Promise<DocumentItem> {
  const response = await apiClient.get<DocumentItem>(
    `/documents/${documentId}`,
  )

  return response.data
}

export async function uploadDocument(
  file: File,
  workspaceId?: string,
): Promise<DocumentUploadResponse> {
  const formData = new FormData()
  formData.append('file', file)

  if (workspaceId) {
    formData.append('workspace_id', workspaceId)
  }

  const response = await apiClient.post<DocumentUploadResponse>(
    '/documents/upload',
    formData,
    {
      timeout: 180_000,
    },
  )

  return response.data
}

export async function downloadDocument(
  documentId: string,
): Promise<{ blob: Blob; filename: string }> {
  const response = await apiClient.get<Blob>(
    `/documents/${documentId}/download`,
    {
      responseType: 'blob',
      timeout: 60_000,
    },
  )

  const disposition = response.headers['content-disposition'] as
    | string
    | undefined

  const encodedFilename = disposition?.match(/filename\*=UTF-8''([^;]+)/i)?.[1]

  let filename = 'document'

  if (encodedFilename) {
    try {
      filename = decodeURIComponent(encodedFilename)
    } catch {
      filename = encodedFilename
    }
  }

  return {
    blob: response.data,
    filename,
  }
}

export async function deleteDocument(documentId: string): Promise<void> {
  await apiClient.delete(`/documents/${documentId}`)
}
