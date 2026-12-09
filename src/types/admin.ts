export interface AdminUser {
  id: string
  name: string
  email: string
  role_id: string
  role: string
  created_at: string
  updated_at: string
}

export interface AdminUserListParams {
  search?: string
  page?: number
  page_size?: number
}

export interface UserRoleUpdateRequest {
  role_id: string
}

export interface AdminRole {
  id: string
  name: string
  description: string | null
  created_at: string
  updated_at: string
  user_count: number
}

export interface AdminPermission {
  id: string
  name: string
  code: string
  description: string | null
  created_at: string
}

export interface RolePermissionResponse {
  role_id: string
  role_name: string
  permissions: AdminPermission[]
}

export interface RolePermissionUpdateRequest {
  permission_ids: string[]
}

export interface DocumentStatusStats {
  pending: number
  processing: number
  ready: number
  failed: number
}

export interface AdminDashboardStats {
  total_users: number
  total_documents: number
  total_workspaces: number
  total_conversations: number
  total_messages: number
  documents_by_status: DocumentStatusStats
}

export type AdminActivityEventType =
  | 'user_registered'
  | 'document_uploaded'
  | 'workspace_created'
  | 'conversation_created'
  | (string & {})

export interface AdminActivityItem {
  event_type: AdminActivityEventType
  description: string
  timestamp: string
  resource_id: string
  resource_name: string | null
  user_id: string | null
  user_name: string | null
}

export interface AdminActivityResponse {
  items: AdminActivityItem[]
}
