import { defineEventHandler, sendRedirect } from 'h3'
import { getKindeClientForEvent } from '../utils/client.legacy'

export default defineEventHandler(async (event) => {
  const logoutURL = await getKindeClientForEvent(event).client.logout(
    event.context.kinde!.sessionManager,
  )
  await sendRedirect(event, logoutURL.href)
})
