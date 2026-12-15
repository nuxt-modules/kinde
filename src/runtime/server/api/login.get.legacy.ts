import { defineEventHandler, sendRedirect, getQuery } from 'h3'
import { getKindeClient } from '../utils/client.legacy'
import { authUrlParamsFromQuery } from '../utils/auth-url-params'
import { useRuntimeConfig } from '#imports'

export default defineEventHandler(async (event) => {
  const { kinde: kindeSettings } = useRuntimeConfig()
  const query: Record<string, string> = getQuery(event)

  const sessionManager = event.context.kinde.sessionManager

  if (query.postLoginRedirectURL) {
    sessionManager.setSessionItem('post-login-redirect-url', query.postLoginRedirectURL)
  }

  const loginURL = await getKindeClient().login(sessionManager, {
    authUrlParams: {
      ...authUrlParamsFromQuery(query),
      audience: kindeSettings.audience,
    },
  })
  await sendRedirect(event, loginURL.href)
})
