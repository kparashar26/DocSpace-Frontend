
/**
 * Administration API functions.
 *
 * All requests use the shared apiClient, which automatically:
 * - Adds the current Bearer access token.
 * - Uses the configured VITE_API_BASE_URL.
 * - Normalizes FastAPI errors into ApiError instances.
 *
 * The backend requires the users.manage permission for these endpoints.
 */

import { apiClient } from './client'

import type {
  AdminActivityResponse,
  AdminDashboardStats,
  AdminPermission,
  AdminRole,
  AdminUser,
  RolePermissionResponse,
  RolePermissionUpdateRequest,
  UserRoleUpdateRequest,
} from '../types/admin'

/**
 * Retrieve dashboard totals calculated from existing database records.
 */
export async function getAdminStats(): Promise<AdminDashboardStats> {
  const response = await apiClient.get<AdminDashboardStats>(
    '/admin/dashboard/stats',
  )

  return response.data
}

/**
 * Retrieve recent administrative activity.
 *
 * The backend returns descriptions and event metadata.
 * It does not return private chat message content.
 */
export async function getAdminActivity(
  limit = 20,
): Promise<AdminActivityResponse> {
  const response = await apiClient.get<AdminActivityResponse>(
    '/admin/dashboard/activity',
    {
      params: { limit },
    },
  )

  return response.data
}

/**
 * Retrieve users with optional name/email search and pagination.
 */
export async function getAdminUsers(
  search = '',
  page = 1,
  pageSize = 20,
): Promise<AdminUser[]> {
  const response = await apiClient.get<AdminUser[]>('/admin/users', {
    params: {
      search: search.trim() || undefined,
      page,
      page_size: pageSize,
    },
  })

  return response.data
}

/**
 * Retrieve one user's safe administrative details.
 */
export async function getAdminUser(
  userId: string,
): Promise<AdminUser> {
  const response = await apiClient.get<AdminUser>(
    `/admin/users/${userId}`,
  )

  return response.data
}

/**
 * Assign an existing role to a user.
 *
 * The backend prevents users from changing their own role and protects
 * the last administrator from being demoted.
 */
export async function updateAdminUserRole(
  userId: string,
  payload: UserRoleUpdateRequest,
): Promise<AdminUser> {
  const response = await apiClient.patch<AdminUser>(
    `/admin/users/${userId}/role`,
    payload,
  )

  return response.data
}

/**
 * Retrieve all roles currently registered in the database.
 */
export async function getAdminRoles(): Promise<AdminRole[]> {
  const response = await apiClient.get<AdminRole[]>('/admin/roles')

  return response.data
}

/**
 * Retrieve all permissions currently registered in the database.
 */
export async function getAdminPermissions(): Promise<AdminPermission[]> {
  const response = await apiClient.get<AdminPermission[]>(
    '/admin/permissions',
  )

  return response.data
}

/**
 * Retrieve the permissions currently assigned to one role.
 */
export async function getRolePermissions(
  roleId: string,
): Promise<RolePermissionResponse> {
  const response = await apiClient.get<RolePermissionResponse>(
    `/admin/roles/${roleId}/permissions`,
  )

  return response.data
}

/**
 * Replace the permission assignments for an existing role.
 *
 * The backend validates permission IDs and prevents an active
 * administrator role from losing users.manage.
 */
export async function updateRolePermissions(
  roleId: string,
  payload: RolePermissionUpdateRequest,
): Promise<RolePermissionResponse> {
  const response = await apiClient.put<RolePermissionResponse>(
    `/admin/roles/${roleId}/permissions`,
    payload,
  )

  return response.data
}
