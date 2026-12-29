import type { SessionUser } from '../../utils/session'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Не указан ID пользователя' })
  }

  const body = await readBody<{
    username?: string
    name?: string
    email?: string
    isActive?: boolean
    groupIds?: string[]
  }>(event)

  const [groups, currentRaw] = await Promise.all([
    fetchAuthentikGroups(event),
    fetchAuthentikUserRaw(event, id)
  ])

  const sessionUser = event.context.user as SessionUser | undefined
  const isSelf = Boolean(sessionUser?.email && currentRaw.email && sessionUser.email === currentRaw.email)

  if (isSelf && body?.isActive === false) {
    throw createError({ statusCode: 400, statusMessage: 'Нельзя деактивировать самого себя' })
  }

  if (isSelf && Array.isArray(body?.groupIds)) {
    const adminGroup = groups.find(group => group.name === 'admins')
    if (adminGroup && !body.groupIds.includes(adminGroup.id)) {
      throw createError({ statusCode: 400, statusMessage: 'Нельзя снять группу admins с самого себя' })
    }
  }

  const payload: Record<string, unknown> = {}
  if (body?.username !== undefined) {
    payload.username = body.username.trim()
  }
  if (body?.name !== undefined) {
    payload.name = body.name.trim()
  }
  if (body?.email !== undefined) {
    payload.email = body.email.trim()
  }
  if (body?.isActive !== undefined) {
    payload.is_active = Boolean(body.isActive)
  }
  if (Array.isArray(body?.groupIds)) {
    payload.groups = body.groupIds
  }

  if (Object.keys(payload).length === 0) {
    throw createError({ statusCode: 400, statusMessage: 'Нет изменений для сохранения' })
  }

  await authentikRequest(event, `/api/v3/core/users/${encodeURIComponent(id)}/`, {
    method: 'PATCH',
    body: payload
  })

  const raw = await fetchAuthentikUserRaw(event, id)
  return normalizeAuthentikUser(raw, groups)
})
