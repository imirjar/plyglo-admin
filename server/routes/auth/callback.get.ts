export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const session = await useDashboardSession(event)
  const pending = session.data.oauth

  if (!pending || query.state !== pending.state) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Некорректный state OIDC'
    })
  }

  if (typeof query.code !== 'string') {
    const oidcError = typeof query.error === 'string' ? query.error : 'Код авторизации отсутствует'
    throw createError({ statusCode: 400, statusMessage: oidcError })
  }

  const tokens = await exchangeCode(event, query.code, pending.verifier)
  const info = await fetchUserInfo(event, tokens.access_token!)
  const user = mapUserInfo(info)

  if (!isAdmin(event, user)) {
    await session.clear()
    throw createError({
      statusCode: 403,
      statusMessage: 'Доступ разрешён только администраторам'
    })
  }

  const redirectTo = sanitizeRedirect(pending.redirectTo)

  await session.update({ user, oauth: undefined })

  return sendRedirect(event, redirectTo, 302)
})
