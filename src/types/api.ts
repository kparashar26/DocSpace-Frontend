export interface ValidationErrorItem {
  type?: string
  loc: Array<string | number>
  msg: string
  input?: unknown
}

export interface FastApiErrorBody {
  detail?: string | ValidationErrorItem[]
}

export interface HealthResponse {
  status: string
}
