import { defineEventHandler, sendRedirect, getQuery, useRuntimeConfig } from 'nuxt/server'
import { getKindeClient } from '../utils/client'
import { withReauthParams } from '../utils/reauth'

export default defineEventHandler(async (event) => {
  const { kinde: kindeSettings } = useRuntimeConfig()
  const query = getQuery<Record<string, string>>(event)

  const sessionManager = event.context.kinde.sessionManager

  if (query.postLoginRedirectURL) {
    sessionManager.setSessionItem('post-login-redirect-url', query.postLoginRedirectURL)
  }

  const registerURL = await getKindeClient().register(sessionManager, {
    authUrlParams: withReauthParams({
      audience: kindeSettings.audience,
      ...query,
    }),
  })
  return sendRedirect(event, registerURL.href)
})
