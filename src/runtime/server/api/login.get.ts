import { defineEventHandler, sendRedirect, getQuery, useRuntimeConfig } from 'nuxt/server'
import { getKindeClient } from '../utils/client'

export default defineEventHandler(async (event) => {
  const { kinde: kindeSettings } = useRuntimeConfig()
  const query = getQuery<Record<string, string>>(event)

  const sessionManager = event.context.kinde.sessionManager

  if (query.postLoginRedirectURL) {
    sessionManager.setSessionItem('post-login-redirect-url', query.postLoginRedirectURL)
  }

  // A Kinde invitation link: register with the code so the invited person joins the organization.
  const invitationCode = typeof query.invitation_code === 'string' && query.invitation_code ? query.invitation_code : undefined
  const options = {
    authUrlParams: {
      audience: kindeSettings.audience,
      ...query,
      ...(invitationCode ? { is_invitation: 'true' } : {}),
    },
  }
  const client = getKindeClient()
  const loginURL = invitationCode
    ? await client.register(sessionManager, options)
    : await client.login(sessionManager, options)
  return sendRedirect(event, loginURL.href)
})
