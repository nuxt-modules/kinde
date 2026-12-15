import { defineEventHandler, sendRedirect } from 'nuxt/server'
import { getKindeClientForEvent } from '../utils/client'

export default defineEventHandler(async (event) => {
  const logoutURL = await getKindeClientForEvent(event).client.logout(
    event.context.kinde!.sessionManager,
  )
  return sendRedirect(event, logoutURL.href)
})
