import { defineEventHandler, sendRedirect, getQuery } from 'h3'
import { getKindeClient } from '../utils/client.legacy'
import { useRuntimeConfig } from '#imports'

export default defineEventHandler(async (event) => {
  const { kinde: kindeSettings } = useRuntimeConfig()
  const query: Record<string, string> = getQuery(event)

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
  await sendRedirect(event, loginURL.href)
})
