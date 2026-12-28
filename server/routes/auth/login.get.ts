export default defineEventHandler(async (event) => {
  const session = await useDashboardSession(event)
  const redirectTo = sanitizeRedirect(getQuery(event).redirect)

  if (session.data.user) {
    return sendRedirect(event, redirectTo, 302)
  }

  const { verifier, challenge } = await createPkce()
  const state = createState()

  await session.update({
    oauth: { state, verifier, redirectTo }
  })

  return sendRedirect(event, buildAuthorizeUrl(event, state, challenge), 302)
})
