import { defineEventHandler, getRequestURL, sendRedirect, useRuntimeConfig } from 'nuxt/server'
import { getKindeClient } from '../utils/client'
import { safeRedirectPath } from '../utils/redirect'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const sessionManager = event.context.kinde.sessionManager

  await getKindeClient().handleRedirectToApp(
    sessionManager,
    getRequestURL(event),
  )

  const storedRedirectURL = await sessionManager.getSessionItem('post-login-redirect-url')
  if (storedRedirectURL) {
    await sessionManager.removeSessionItem('post-login-redirect-url')
  }

  // Checked again here in case the session holds a value stored before this check existed.
  const postLoginRedirectURL = safeRedirectPath(storedRedirectURL, getRequestURL(event).origin)
  if (postLoginRedirectURL) {
    return sendRedirect(event, postLoginRedirectURL)
  }

  return sendRedirect(event, config.kinde.postLoginRedirectURL || '/')
})
