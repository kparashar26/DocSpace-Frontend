
import { apiClient } from './client'
import type { Workspace, WorkspacePayload } from '../types/workspace'

export async function getWorkspaces(): Promise<Workspace[]> {
  const response = await apiClient.get<Workspace[]>('/workspaces')
  return response.data
}

export async function getWorkspace(
  workspaceId: string,
): Promise<Workspace> {
  const response = await apiClient.get<Workspace>(
    `/workspaces/${workspaceId}`,
  )
  return response.data
}

export async function createWorkspace(
  payload: WorkspacePayload,
): Promise<Workspace> {
  const response = await apiClient.post<Workspace>('/workspaces', payload)
  return response.data
}

export async function updateWorkspace(
  workspaceId: string,
  payload: WorkspacePayload,
): Promise<Workspace> {
  const response = await apiClient.patch<Workspace>(
    `/workspaces/${workspaceId}`,
    payload,
  )
  return response.data
}

export async function deleteWorkspace(
  workspaceId: string,
): Promise<void> {
  await apiClient.delete(`/workspaces/${workspaceId}`)
}
