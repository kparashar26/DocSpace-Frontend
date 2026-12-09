import axios from 'axios'
import type { FastApiErrorBody, ValidationErrorItem } from '../types/api'

export class ApiError extends Error {
  readonly status: number
  readonly detail: string
  readonly validationErrors: ValidationErrorItem[]

  constructor(
    status: number,
    detail: string,
    validationErrors: ValidationErrorItem[] = [],
  ) {
    super(detail)
    this.name = 'ApiError'
    this.status = status
    this.detail = detail
    this.validationErrors = validationErrors
  }
}

const DEFAULT_STATUS_MESSAGES: Record<number, string> = {
  400: 'The request was invalid. Please check your input and try again.',
  401: 'Your session is invalid or has expired. Please sign in again.',
  403: 'You do not have permission to perform this action.',
  404: 'The requested resource could not be found.',
  409: 'This action conflicts with an existing record.',
  413: 'The uploaded file exceeds the 25 MB limit.',
  415: 'Unsupported file type. Only PDF, DOCX, and TXT files are allowed.',
  422: 'Please review the submitted fields and correct any validation errors.',
  500: 'An unexpected server error occurred. Please try again later.',
  502: 'A backing storage or search service returned an error.',
  503: 'A required backend service is temporarily unavailable.',
}

function formatValidationErrors(items: ValidationErrorItem[]): string {
  if (items.length === 0) {
    return DEFAULT_STATUS_MESSAGES[422]
  }

  return items
    .map((item) => {
      const field = item.loc
        .filter((part) => part !== 'body' && part !== 'query')
        .join('.')
      return field ? `${field}: ${item.msg}` : item.msg
    })
    .join('; ')
}

/**
 * Convert an unknown thrown error (typically AxiosError) into a consistent ApiError.
 */
export function normalizeApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error
  }

  if (axios.isAxiosError<FastApiErrorBody>(error)) {
    const status = error.response?.status ?? 0
    const detail = error.response?.data?.detail

    if (Array.isArray(detail)) {
      return new ApiError(status, formatValidationErrors(detail), detail)
    }

    if (typeof detail === 'string' && detail.trim().length > 0) {
      return new ApiError(status, detail)
    }

    if (status === 0) {
      return new ApiError(
        0,
        'Unable to reach the DocSpace API server. Check that the backend is running.',
      )
    }

    return new ApiError(
      status,
      DEFAULT_STATUS_MESSAGES[status] ?? `Request failed with status ${status}.`,
    )
  }

  if (error instanceof Error) {
    return new ApiError(0, error.message)
  }

  return new ApiError(0, 'An unexpected error occurred.')
}
