import type { H3Event } from 'h3'

export interface AdminGroup {
  id: string
  name: string
}

export interface AdminUser {
  id: string
  uid: string
  username: string
  name: string
  email: string
  isActive: boolean
  isSuperuser: boolean
  avatar?: string
  lastLogin?: string
  groups: AdminGroup[]
}

interface AuthentikGroupRaw {
  pk?: string | number
  name?: string
}

interface AuthentikUserRaw {
  pk?: string | number
  uid?: string
  uuid?: string
  username?: string
  name?: string
  email?: string
  is_active?: boolean
  is_superuser?: boolean
  avatar?: string
  last_login?: string | null
  groups?: unknown
}

interface AuthentikPage<T> {
  results?: T[]
  pagination?: {
    next?: number | string | null
  }
}

export function authentikConfig(event: H3Event) {
  return useRuntimeConfig(event).authentik
}

export async function authentikRequest<T>(
  event: H3Event,
  path: string,
  options: { method?: string, body?: unknown } = {}
): Promise<T> {
  const config = authentikConfig(event)
  const baseUrl = String(config.apiUrl || '').replace(/\/$/, '')
  const token = String(config.apiToken || '')

  if (!baseUrl) {
    throw createError({ statusCode: 500, statusMessage: 'NUXT_AUTHENTIK_API_URL не настроен' })
  }
  if (!token) {
    throw createError({ statusCode: 500, statusMessage: 'NUXT_AUTHENTIK_API_TOKEN не настроен' })
  }

  const url = new URL(path, `${baseUrl}/`)
  const method = options.method || 'GET'
  const headers: Record<string, string> = {
    Accept: 'application/json',
    Authorization: `Bearer ${token}`
  }

  let body: string | undefined
  if (options.body !== undefined) {
    body = JSON.stringify(options.body)
    headers['Content-Type'] = 'application/json'
  }

  let response: Response
  try {
    response = await fetch(url, { method, headers, body })
  } catch (error) {
    console.error('Authentik API request failed', url.toString(), error)
    throw createError({ statusCode: 502, statusMessage: 'Authentik API недоступен' })
  }

  if (response.status === 204) {
    return undefined as T
  }

  const text = await response.text()

  if (!response.ok) {
    let message = text || response.statusText
    try {
      const parsed = JSON.parse(text) as { detail?: string, error?: string, message?: string }
      message = parsed.detail || parsed.error || parsed.message || text
    } catch {
      // Ответ может быть обычным текстом.
    }

    throw createError({
      statusCode: response.status,
      statusMessage: message.replace(/\s+/g, ' ').slice(0, 200)
    })
  }

  if (!text) {
    return undefined as T
  }

  return JSON.parse(text) as T
}

function hasNextPage(value: unknown) {
  if (typeof value === 'number') {
    return value > 0
  }
  if (typeof value === 'string') {
    return value !== '' && value !== '0'
  }
  return false
}

function pageUrl(basePath: string, page: number | string) {
  if (typeof page === 'string' && /^https?:\/\//.test(page)) {
    return page
  }

  const parsed = new URL(basePath, 'http://authentik.local')
  parsed.searchParams.set('page_size', '100')
  parsed.searchParams.set('page', String(page))
  return `${parsed.pathname}${parsed.search}`
}

async function fetchAllPages<T>(event: H3Event, path: string): Promise<T[]> {
  const results: T[] = []
  let next: string | number = 1
  let url = pageUrl(path, next)

  while (url) {
    const page = await authentikRequest<AuthentikPage<T>>(event, url)
    results.push(...(page.results ?? []))

    const nextPage = page.pagination?.next
    if (!hasNextPage(nextPage)) {
      break
    }

    next = nextPage as string | number
    url = pageUrl(path, next)
  }

  return results
}

export async function fetchAuthentikGroups(event: H3Event): Promise<AdminGroup[]> {
  const raw = await fetchAllPages<AuthentikGroupRaw>(event, '/api/v3/core/groups/')

  return raw
    .map(group => ({
      id: String(group.pk ?? ''),
      name: group.name ?? ''
    }))
    .filter(group => group.id && group.name)
    .sort((a, b) => a.name.localeCompare(b.name))
}

export async function fetchAuthentikUsersRaw(event: H3Event) {
  return await fetchAllPages<AuthentikUserRaw>(event, '/api/v3/core/users/')
}

export async function fetchAuthentikUserRaw(event: H3Event, id: string) {
  return await authentikRequest<AuthentikUserRaw>(
    event,
    `/api/v3/core/users/${encodeURIComponent(id)}/`
  )
}

function groupRefId(value: unknown) {
  if (typeof value === 'string') {
    return value
  }
  if (typeof value === 'number') {
    return String(value)
  }
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>
    const id = record.pk ?? record.id
    if (typeof id === 'string' || typeof id === 'number') {
      return String(id)
    }
  }
  return null
}

export function normalizeAuthentikUser(raw: AuthentikUserRaw, groups: AdminGroup[]): AdminUser {
  const groupsById = new Map(groups.map(group => [group.id, group]))
  const userGroups: AdminGroup[] = []
  const refs = Array.isArray(raw.groups) ? raw.groups : []

  for (const ref of refs) {
    if (ref && typeof ref === 'object') {
      const record = ref as Record<string, unknown>
      const id = String(record.pk ?? record.id ?? '')
      const name = typeof record.name === 'string' ? record.name : ''
      if (id && name) {
        userGroups.push({ id, name })
        continue
      }
    }

    const id = groupRefId(ref)
    const group = id ? groupsById.get(id) : undefined
    if (group) {
      userGroups.push(group)
    }
  }

  return {
    id: String(raw.pk ?? ''),
    uid: String(raw.uid ?? raw.uuid ?? raw.pk ?? ''),
    username: raw.username ?? '',
    name: raw.name ?? '',
    email: raw.email ?? '',
    isActive: raw.is_active !== false,
    isSuperuser: raw.is_superuser === true,
    avatar: raw.avatar || undefined,
    lastLogin: raw.last_login || undefined,
    groups: userGroups
  }
}
