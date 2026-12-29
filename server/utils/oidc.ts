import type { H3Event } from 'h3'
import type { SessionUser } from './session'

interface OidcTokenResponse {
  access_token?: string
  id_token?: string
  error?: string
  error_description?: string
}

interface OidcUserInfo {
  sub?: string
  name?: string
  given_name?: string
  family_name?: string
  preferred_username?: string
  nickname?: string
  email?: string
  picture?: string
  groups?: unknown
  is_superuser?: unknown
}

export function oidcConfig(event: H3Event) {
  return useRuntimeConfig(event).oidc
}

export function siteUrl(event: H3Event) {
  return String(useRuntimeConfig(event).public.siteUrl).replace(/\/$/, '')
}

export function oidcRedirectUri(event: H3Event) {
  return `${siteUrl(event)}/auth/callback`
}

function toBase64Url(bytes: Uint8Array) {
  let binary = ''
  for (const byte of bytes) {
    binary += String.fromCharCode(byte)
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export async function createPkce() {
  const verifierBytes = new Uint8Array(32)
  crypto.getRandomValues(verifierBytes)
  const verifier = toBase64Url(verifierBytes)
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))

  return { verifier, challenge: toBase64Url(new Uint8Array(digest)) }
}

export function createState() {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  return toBase64Url(bytes)
}

export function buildAuthorizeUrl(event: H3Event, state: string, challenge: string) {
  const oidc = oidcConfig(event)
  const url = new URL(oidc.authorizeUrl)

  url.searchParams.set('client_id', oidc.clientId)
  url.searchParams.set('response_type', 'code')
  url.searchParams.set('redirect_uri', oidcRedirectUri(event))
  url.searchParams.set('scope', 'openid profile email groups')
  url.searchParams.set('state', state)
  url.searchParams.set('code_challenge', challenge)
  url.searchParams.set('code_challenge_method', 'S256')

  return url.toString()
}

export function sanitizeRedirect(value: unknown) {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) {
    return '/'
  }
  return value
}

export async function exchangeCode(event: H3Event, code: string, verifier: string) {
  const oidc = oidcConfig(event)
  const params = new URLSearchParams({
    grant_type: 'authorization_code',
    client_id: oidc.clientId,
    code,
    redirect_uri: oidcRedirectUri(event),
    code_verifier: verifier
  })

  const response = await fetch(oidc.tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params.toString()
  })

  const payload = await response.json().catch(() => ({})) as OidcTokenResponse

  if (!response.ok || !payload.access_token) {
    console.error('OIDC token exchange failed', response.status, payload)
    throw createError({
      statusCode: 502,
      statusMessage: payload.error_description || 'Не удалось обменять код авторизации'
    })
  }

  return payload
}

export async function fetchUserInfo(event: H3Event, accessToken: string) {
  const oidc = oidcConfig(event)
  const response = await fetch(oidc.userinfoUrl, {
    headers: { Authorization: `Bearer ${accessToken}` }
  })

  if (!response.ok) {
    console.error('OIDC userinfo request failed', response.status)
    throw createError({
      statusCode: 502,
      statusMessage: 'Не удалось получить данные пользователя'
    })
  }

  return await response.json() as OidcUserInfo
}

export function mapUserInfo(info: OidcUserInfo): SessionUser {
  const fullName = [info.given_name, info.family_name].filter(Boolean).join(' ')

  return {
    id: info.sub ?? '',
    name: info.name || fullName || info.preferred_username || info.nickname || info.email || 'Пользователь',
    email: info.email ?? '',
    groups: Array.isArray(info.groups) ? info.groups.filter((group): group is string => typeof group === 'string') : [],
    avatar: info.picture || undefined,
    isSuperuser: info.is_superuser === true
  }
}

export function isAdmin(event: H3Event, user: SessionUser) {
  return user.isSuperuser === true || user.groups.includes(oidcConfig(event).adminGroup)
}
