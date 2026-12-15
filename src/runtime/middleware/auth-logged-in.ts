import type { NitroRouteRules } from 'nitropack'
import { withQuery } from 'ufo'
import endpoints from '#build/kinde-routes.config.mjs'
import { hasKindeRouteRules } from '#build/kinde-route-rules.mjs'
import type { AccessResponse } from '../types'
import { abortNavigation, createError, defineNuxtRouteMiddleware, navigateTo, useNuxtApp, getRouteRules } from '#imports'

function rejectNavigation(statusCode: number, message: string) {
  if (import.meta.server) {
    return createError({
      statusCode,
      message,
    })
  }
  return abortNavigation()
}

/**
 * A Kinde invitation link lands on the app with `?invitation_code=`. Send it to registration
 * with the code, so the invited person joins the organization instead of seeing the
 * standard sign-in page.
 */
function loginRedirectFor(to: { query: Record<string, unknown> }, fallback?: string) {
  const invitationCode = to.query.invitation_code
  if (typeof invitationCode === 'string' && invitationCode) {
    return withQuery(endpoints.register, { invitation_code: invitationCode, is_invitation: 'true' })
  }
  return fallback
}

export default defineNuxtRouteMiddleware(async (to, from) => {
  if (to.path === from.path && import.meta.client) {
    return
  }
  const nuxt = useNuxtApp()

  function denyAccess(redirectURL?: string, external = false) {
    if (redirectURL) {
      return navigateTo(redirectURL, { external })
    }
    return rejectNavigation(401, 'You must be logged in to access this page')
  }

  if (!hasKindeRouteRules) {
    // not logged in, deny access
    if (!nuxt.$auth.loggedIn) {
      return denyAccess(loginRedirectFor(to, endpoints.login), true)
    }
    // allow access
    return
  }

  if (import.meta.client) {
    // on client don't have access to route rules, check server
    const fetchResult = await $fetch<AccessResponse>(endpoints.access, {
      method: 'POST',
      body: {
        path: to.path,
      },
    })
    if (!fetchResult.access && fetchResult.redirectUrl) {
      return denyAccess(fetchResult.redirectUrl, fetchResult.external)
    }
    return
  }

  const { kinde: kindeConfig } = await getRouteRules({ path: to.path }) as NitroRouteRules

  // always deny access if not logged in
  if (!nuxt.$auth.loggedIn) {
    return denyAccess(loginRedirectFor(to, kindeConfig?.redirectUrl || endpoints.login), kindeConfig?.external ?? true)
  }

  // if no config or public route, allow access
  if (!kindeConfig || kindeConfig.public) {
    return
  }

  // user is logged in, check permissions
  if (kindeConfig?.permissions) {
    const usersPermissions = await nuxt.ssrContext!.event.context.kinde.getPermissions()

    if (!Object.keys(kindeConfig.permissions).some(item => usersPermissions.permissions?.includes(item))) {
      return denyAccess(kindeConfig?.redirectUrl, kindeConfig?.external)
    }
  }
})
