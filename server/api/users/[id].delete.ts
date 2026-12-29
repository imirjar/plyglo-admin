import type { SessionUser } from '../../utils/session'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Не указан ID пользователя' })
  }

  const raw = await fetchAuthentikUserRaw(event, id)
  const sessionUser = event.context.user as SessionUser | undefined

  if (sessionUser?.email && raw.email && sessionUser.email === raw.email) {
    throw createError({ statusCode: 400, statusMessage: 'Нельзя удалить самого себя' })
  }

  await authentikRequest(event, `/api/v3/core/users/${encodeURIComponent(id)}/`, {
    method: 'DELETE'
  })

  return sendNoContent(event, 204)
})
