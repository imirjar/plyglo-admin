import type { SessionUser } from '../../utils/session'

const ALLOWED_METHODS = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE'])
const TARGETS = new Set(['study', 'progress'])

function queryString(query: Record<string, unknown>) {
  const params = new URLSearchParams()

  for (const [key, value] of Object.entries(query)) {
    if (Array.isArray(value)) {
      for (const item of value) {
        if (item !== undefined && item !== null) {
          params.append(key, String(item))
        }
      }
    } else if (value !== undefined && value !== null) {
      params.set(key, String(value))
    }
  }

  return params.toString()
}

export default defineEventHandler(async (event) => {
  const path = getRouterParam(event, 'path') || ''
  const [target, ...rest] = path.split('/').filter(Boolean)

  if (!target || !TARGETS.has(target) || rest.length === 0) {
    throw createError({ statusCode: 404, statusMessage: 'Маршрут не найден' })
  }

  const method = event.method.toUpperCase()

  if (!ALLOWED_METHODS.has(method)) {
    throw createError({ statusCode: 405, statusMessage: 'Метод не поддерживается' })
  }

  const config = useRuntimeConfig(event)
  const base = String(target === 'study' ? config.studyUrl : config.progressUrl).replace(/\/$/, '')
  const url = new URL(`${base}/${rest.join('/')}`)

  const query = queryString(getQuery(event))
  if (query) {
    url.search = query
  }

  const user = event.context.user as SessionUser
  const headers: Record<string, string> = {
    'Accept': 'application/json',
    'X-Auth-Request-User': user.id,
    'X-Auth-Request-Email': user.email,
    'X-Auth-Request-Groups': user.groups.join(',')
  }

  let body: string | undefined
  if (method !== 'GET' && method !== 'DELETE') {
    const payload = await readBody(event)
    if (payload !== undefined) {
      body = JSON.stringify(payload)
      headers['Content-Type'] = 'application/json'
    }
  }

  let response: Response
  try {
    response = await fetch(url, { method, headers, body })
  } catch (error) {
    console.error('Backend request failed', url.toString(), error)
    throw createError({ statusCode: 502, statusMessage: 'Сервис недоступен' })
  }

  if (response.status === 204) {
    return sendNoContent(event, 204)
  }

  const text = await response.text()

  if (!response.ok) {
    let message = text || response.statusText
    try {
      const parsed = JSON.parse(text) as { error?: string, message?: string }
      message = parsed.error || parsed.message || message
    } catch {
      // Ответ может быть обычным текстом.
    }

    throw createError({
      statusCode: response.status,
      statusMessage: message.replace(/\s+/g, ' ').slice(0, 200)
    })
  }

  if (!text) {
    return null
  }

  return JSON.parse(text)
})
