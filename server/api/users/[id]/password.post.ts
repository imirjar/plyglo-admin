export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Не указан ID пользователя' })
  }

  const body = await readBody<{ password?: string }>(event)
  const password = body?.password || ''

  if (!password) {
    throw createError({ statusCode: 400, statusMessage: 'Укажите новый пароль' })
  }

  await authentikRequest(event, `/api/v3/core/users/${encodeURIComponent(id)}/set_password/`, {
    method: 'POST',
    body: { password }
  })

  return { ok: true }
})
