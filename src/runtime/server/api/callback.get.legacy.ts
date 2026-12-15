import { defineEventHandler, getRequestURL, sendRedirect } from 'h3'
import { getKindeClientForEvent } from '../utils/client.legacy'
import { rebaseOntoPreview } from '../utils/preview'
import { useRuntimeConfig } from '#imports'

const config = useRuntimeConfig()

export default defineEventHandler(async (event) => {
  const sessionManager = event.context.kinde.sessionManager

  const { client, preview } = getKindeClientForEvent(event)
  await client.handleRedirectToApp(
    sessionManager,
    getRequestURL(event),
  )

  const postLoginRedirectURL = await sessionManager.getSessionItem('post-login-redirect-url') as string

  if (postLoginRedirectURL) {
    await sessionManager.removeSessionItem('post-login-redirect-url')
    await sendRedirect(event, postLoginRedirectURL)
    return
  }

  await sendRedirect(event, rebaseOntoPreview(config.kinde.postLoginRedirectURL || '/', preview))
})
