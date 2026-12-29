export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Не указан ID пользователя' })
  }

  const [groups, raw] = await Promise.all([
    fetchAuthentikGroups(event),
    fetchAuthentikUserRaw(event, id)
  ])

  return {
    user: normalizeAuthentikUser(raw, groups),
    groups
  }
})
