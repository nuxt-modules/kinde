import { defineEventHandler, getRequestURL, sendRedirect } from 'h3'
import { getKindeClient } from '../utils/client.legacy'
import { safeRedirectPath } from '../utils/redirect'
import { useRuntimeConfig } from '#imports'

const config = useRuntimeConfig()

export default defineEventHandler(async (event) => {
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
    await sendRedirect(event, postLoginRedirectURL)
    return
  }

  await sendRedirect(event, config.kinde.postLoginRedirectURL || '/')
})
