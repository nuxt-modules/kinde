import { defineEventHandler, getRequestURL, sendRedirect, useRuntimeConfig } from 'nuxt/server'
import { getKindeClient } from '../utils/client'
import { isReplayedCallbackError } from '../utils/callback'
// @ts-expect-error virtual file
import endpoints from 'kinde-routes.mjs'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const sessionManager = event.context.kinde.sessionManager

  try {
    await getKindeClient().handleRedirectToApp(
      sessionManager,
      getRequestURL(event),
    )
  }
  catch (error) {
    if (!isReplayedCallbackError(error)) throw error
    const signedIn = await event.context.kinde.isAuthenticated().catch(() => false)
    if (!signedIn) {
      return sendRedirect(event, endpoints.login)
    }
  }

  const postLoginRedirectURL = await sessionManager.getSessionItem('post-login-redirect-url') as string

  if (postLoginRedirectURL) {
    await sessionManager.removeSessionItem('post-login-redirect-url')
    return sendRedirect(event, postLoginRedirectURL)
  }

  return sendRedirect(event, config.kinde.postLoginRedirectURL || '/')
})
