import type { SessionUser } from '../utils/session'

const PUBLIC_PREFIXES = [
  '/auth/',
  '/_nuxt',
  '/__nuxt',
  '/__vite',
  '/@',
  '/node_modules/',
  '/favicon',
  '/robots.txt'
]

export default defineEventHandler(async (event) => {
  const path = (event.path || '/').split('?')[0] || '/'

  if (PUBLIC_PREFIXES.some(prefix => path.startsWith(prefix))) {
    return
  }

  if (/\.\w+$/.test(path)) {
    return
  }

  const session = await useDashboardSession(event)
  const user = session.data.user

  if (!user) {
    if (path.startsWith('/api/')) {
      throw createError({ statusCode: 401, statusMessage: 'Требуется авторизация' })
    }

    const redirect = sanitizeRedirect(event.path)
    return sendRedirect(event, `/auth/login?redirect=${encodeURIComponent(redirect)}`, 302)
  }

  if (!isAdmin(event, user)) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Доступ разрешён только администраторам'
    })
  }

  event.context.user = user satisfies SessionUser
})
