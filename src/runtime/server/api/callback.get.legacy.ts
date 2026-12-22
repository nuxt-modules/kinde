import { defineEventHandler, getQuery, getRequestURL, sendRedirect } from 'h3'
import { getKindeClient } from '../utils/client.legacy'
import { reauthLoginRedirect } from '../utils/reauth'
// @ts-expect-error virtual file
import endpoints from 'kinde-routes.mjs'
import { useRuntimeConfig } from '#imports'

const config = useRuntimeConfig()

export default defineEventHandler(async (event) => {
  const sessionManager = event.context.kinde.sessionManager

  const reauthRedirect = reauthLoginRedirect(getQuery(event), endpoints.login)
  if (reauthRedirect) {
    await sendRedirect(event, reauthRedirect)
    return
  }

  await getKindeClient().handleRedirectToApp(
    sessionManager,
    getRequestURL(event),
  )

  const postLoginRedirectURL = await sessionManager.getSessionItem('post-login-redirect-url') as string

  if (postLoginRedirectURL) {
    await sessionManager.removeSessionItem('post-login-redirect-url')
    await sendRedirect(event, postLoginRedirectURL)
    return
  }

  await sendRedirect(event, config.kinde.postLoginRedirectURL || '/')
})
