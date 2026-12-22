import { defineEventHandler, getRequestURL, sendRedirect } from 'h3'
import { getKindeClient } from '../utils/client.legacy'
import { isReplayedCallbackError } from '../utils/callback'
// @ts-expect-error virtual file
import endpoints from 'kinde-routes.mjs'
import { useRuntimeConfig } from '#imports'

const config = useRuntimeConfig()

export default defineEventHandler(async (event) => {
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
      await sendRedirect(event, endpoints.login)
      return
    }
  }

  const postLoginRedirectURL = await sessionManager.getSessionItem('post-login-redirect-url') as string

  if (postLoginRedirectURL) {
    await sessionManager.removeSessionItem('post-login-redirect-url')
    await sendRedirect(event, postLoginRedirectURL)
    return
  }

  await sendRedirect(event, config.kinde.postLoginRedirectURL || '/')
})
