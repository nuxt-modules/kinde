import { defineEventHandler, getRequestURL, sendRedirect, useRuntimeConfig } from 'nuxt/server'
import { getKindeClientForEvent } from '../utils/client'
import { rebaseOntoPreview } from '../utils/preview'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const sessionManager = event.context.kinde.sessionManager

  const { client, preview } = getKindeClientForEvent(event)
  await client.handleRedirectToApp(
    sessionManager,
    getRequestURL(event),
  )

  const postLoginRedirectURL = await sessionManager.getSessionItem('post-login-redirect-url') as string

  if (postLoginRedirectURL) {
    await sessionManager.removeSessionItem('post-login-redirect-url')
    return sendRedirect(event, postLoginRedirectURL)
  }

  return sendRedirect(event, rebaseOntoPreview(config.kinde.postLoginRedirectURL || '/', preview))
})
