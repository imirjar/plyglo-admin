type BackendTarget = 'study' | 'progress'

interface BackendRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: Record<string, unknown>
  query?: Record<string, string | undefined>
}

export function backendUrl(target: BackendTarget, path: string) {
  const normalized = path.startsWith('/') ? path : `/${path}`
  return `/api/backend/${target}${normalized}`
}

export function backendRequest<T>(target: BackendTarget, path: string, options: BackendRequestOptions = {}) {
  return $fetch<T>(backendUrl(target, path), {
    method: options.method || 'GET',
    body: options.body,
    query: options.query
  })
}

export function formatDate(value: string) {
  if (!value) {
    return '—'
  }

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return '—'
  }

  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date)
}

export function getApiError(error: unknown) {
  if (error && typeof error === 'object' && 'data' in error) {
    const data = (error as { data?: unknown }).data
    if (data && typeof data === 'object') {
      const message = (data as { message?: unknown }).message
      if (typeof message === 'string' && message) {
        return message
      }

      const statusMessage = (data as { statusMessage?: unknown }).statusMessage
      if (typeof statusMessage === 'string' && statusMessage) {
        return statusMessage
      }
    }
  }

  if (error instanceof Error && error.message) {
    return error.message
  }

  return 'Произошла ошибка'
}
