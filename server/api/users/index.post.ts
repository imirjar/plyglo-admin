export default defineEventHandler(async (event) => {
  const body = await readBody<{
    username?: string
    name?: string
    email?: string
    password?: string
    isActive?: boolean
    groupIds?: string[]
  }>(event)

  const username = (body?.username || '').trim()
  const password = body?.password || ''

  if (!username) {
    throw createError({ statusCode: 400, statusMessage: 'Укажите логин' })
  }
  if (!password) {
    throw createError({ statusCode: 400, statusMessage: 'Укажите пароль' })
  }

  const created = await authentikRequest<{ pk?: string | number }>(event, '/api/v3/core/users/', {
    method: 'POST',
    body: {
      username,
      name: (body?.name || '').trim(),
      email: (body?.email || '').trim(),
      is_active: body?.isActive !== false
    }
  })

  const id = String(created?.pk || '')
  if (!id) {
    throw createError({ statusCode: 502, statusMessage: 'Authentik не вернул ID пользователя' })
  }

  try {
    if (Array.isArray(body?.groupIds)) {
      await authentikRequest(event, `/api/v3/core/users/${encodeURIComponent(id)}/`, {
        method: 'PATCH',
        body: { groups: body.groupIds }
      })
    }

    await authentikRequest(event, `/api/v3/core/users/${encodeURIComponent(id)}/set_password/`, {
      method: 'POST',
      body: { password }
    })
  } catch (error) {
    try {
      await authentikRequest(event, `/api/v3/core/users/${encodeURIComponent(id)}/`, {
        method: 'DELETE'
      })
    } catch {
      // Не удалось откатить созданного пользователя.
    }
    throw error
  }

  const groups = await fetchAuthentikGroups(event)
  const raw = await fetchAuthentikUserRaw(event, id)

  return normalizeAuthentikUser(raw, groups)
})
