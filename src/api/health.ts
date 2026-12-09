import type { HealthResponse } from '../types/api'
import { apiClient } from './client'

export async function getApiHealth(): Promise<HealthResponse> {
  const { data } = await apiClient.get<HealthResponse>('/health')
  return data
}
