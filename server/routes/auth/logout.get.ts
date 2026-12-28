export default defineEventHandler(async (event) => {
  const session = await useDashboardSession(event)
  await session.clear()

  const oidc = oidcConfig(event)
  const url = new URL(oidc.endSessionUrl)
  url.searchParams.set('post_logout_redirect_uri', `${siteUrl(event)}/`)

  return sendRedirect(event, url.toString(), 302)
})
