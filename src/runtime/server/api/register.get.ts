import { defineEventHandler, getRequestURL, sendRedirect, getQuery, useRuntimeConfig } from 'nuxt/server'
import { getKindeClient } from '../utils/client'
import { safeRedirectPath } from '../utils/redirect'

export default defineEventHandler(async (event) => {
  const { kinde: kindeSettings } = useRuntimeConfig()
  const query = getQuery<Record<string, string>>(event)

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
  return sendRedirect(event, registerURL.href)
})
