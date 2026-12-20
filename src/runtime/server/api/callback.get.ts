import { defineEventHandler, getQuery, getRequestURL, sendRedirect, useRuntimeConfig } from 'nuxt/server'
import { getKindeClient } from '../utils/client'
import { reauthLoginRedirect } from '../utils/reauth'
// @ts-expect-error virtual file
import endpoints from 'kinde-routes.mjs'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const sessionManager = event.context.kinde.sessionManager

  const reauthRedirect = reauthLoginRedirect(getQuery(event), endpoints.login)
  if (reauthRedirect) {
    return sendRedirect(event, reauthRedirect)
  }

  await getKindeClient().handleRedirectToApp(
    sessionManager,
    getRequestURL(event),
  )

  const postLoginRedirectURL = await sessionManager.getSessionItem('post-login-redirect-url') as string

  if (postLoginRedirectURL) {
    await sessionManager.removeSessionItem('post-login-redirect-url')
    return sendRedirect(event, postLoginRedirectURL)
  }

  return sendRedirect(event, config.kinde.postLoginRedirectURL || '/')
})
