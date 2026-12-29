import type { H3Event } from 'h3'

export interface SessionUser {
  id: string
  name: string
  email: string
  groups: string[]
  avatar?: string
  isSuperuser?: boolean
}

export interface PendingAuth {
  state: string
  verifier: string
  redirectTo: string
}

export interface AdminSession {
  user?: SessionUser
  oauth?: PendingAuth
}

export function getSessionConfig(event: H3Event) {
  const config = useRuntimeConfig(event)
  const password = String(config.sessionPassword || '')

  if (password.length < 32) {
    throw createError({
      statusCode: 500,
      statusMessage: 'NUXT_SESSION_PASSWORD must be at least 32 characters'
    })
  }

  return {
    name: 'plyglo-admin-session',
    password,
    maxAge: 60 * 60 * 24 * 7,
    cookie: {
      httpOnly: true,
      sameSite: 'lax' as const,
      secure: String(config.public.siteUrl).startsWith('https://'),
      path: '/'
    }
  }
}

export function useAdminSession(event: H3Event) {
  return useSession<AdminSession>(event, getSessionConfig(event))
}
