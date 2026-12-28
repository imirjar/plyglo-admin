import type { SessionUser } from '../utils/session'

export default defineEventHandler((event) => {
  const user = event.context.user as SessionUser | undefined

  if (!user) {
    throw createError({ statusCode: 401, statusMessage: 'Требуется авторизация' })
  }

  return user
})
