export default defineEventHandler(async (event) => {
  const groups = await fetchAuthentikGroups(event)
  const rawUsers = await fetchAuthentikUsersRaw(event)

  return {
    users: rawUsers
      .map(user => normalizeAuthentikUser(user, groups))
      .sort((a, b) => a.username.localeCompare(b.username)),
    groups
  }
})
