import { defineEventHandler, sendRedirect, getQuery } from 'h3'
import { getKindeClientForEvent } from '../utils/client.legacy'
import { useRuntimeConfig } from '#imports'

export default defineEventHandler(async (event) => {
  const { kinde: kindeSettings } = useRuntimeConfig()
  const query: Record<string, string> = getQuery(event)

  const sessionManager = event.context.kinde.sessionManager

  if (query.postLoginRedirectURL) {
    sessionManager.setSessionItem('post-login-redirect-url', query.postLoginRedirectURL)
  }

  const registerURL = await getKindeClientForEvent(event).client.register(sessionManager, {
    authUrlParams: {
      audience: kindeSettings.audience,
      ...query,
    },
  })
  await sendRedirect(event, registerURL.href)
})
