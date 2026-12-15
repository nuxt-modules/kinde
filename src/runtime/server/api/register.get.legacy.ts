import { defineEventHandler, getRequestURL, sendRedirect, getQuery } from 'h3'
import { getKindeClient } from '../utils/client.legacy'
import { safeRedirectPath } from '../utils/redirect'
import { useRuntimeConfig } from '#imports'

export default defineEventHandler(async (event) => {
  const { kinde: kindeSettings } = useRuntimeConfig()
  const query: Record<string, string> = getQuery(event)

  const sessionManager = event.context.kinde.sessionManager

  const postLoginRedirectURL = safeRedirectPath(query.postLoginRedirectURL, getRequestURL(event).origin)
  if (postLoginRedirectURL) {
    sessionManager.setSessionItem('post-login-redirect-url', postLoginRedirectURL)
  }

  const registerURL = await getKindeClient().register(sessionManager, {
    authUrlParams: {
      audience: kindeSettings.audience,
      ...query,
    },
  })
  await sendRedirect(event, registerURL.href)
})
