// TODO: fix issue in `mkdist`
import type { Plugin } from 'nuxt/app'
import type { UserType } from '@kinde-oss/kinde-typescript-sdk'
import type { AuthState, KindeContext } from './types'
import { defineNuxtPlugin, shallowRef, useState, useRequestEvent } from '#imports'

export default defineNuxtPlugin(async () => {
  const state = useState<AuthState>('auth', shallowRef)
  if (import.meta.server) {
    const kinde = useRequestEvent()!.context.kinde
    const isLoggedIn = await kinde.isAuthenticated()
    const user = isLoggedIn ? await loadUser(kinde) : null
    state.value = user
      ? { loggedIn: true, user }
      : { loggedIn: false, user: null }
  }

  return {
    provide: {
      auth: state.value,
    },
  }
}) as Plugin<{ auth: AuthState }>

/**
 * Kinde's user profile endpoint answers a token it won't accept with an empty 403, and the
 * SDK parses that body as JSON. Left uncaught, that failed every server-rendered page with
 * "Unexpected end of JSON input". Fall back to the claims in the ID token, which are read
 * from the session without a network request, and only treat the visitor as signed out if
 * neither is available.
 */
async function loadUser(kinde: KindeContext): Promise<UserType | null> {
  try {
    return await kinde.getUserProfile()
  }
  catch (error) {
    console.warn(`[nuxt-kinde] Could not load the user profile, using the ID token instead: ${(error as Error)?.message ?? error}`)
  }
  try {
    return await kinde.getUser()
  }
  catch {
    return null
  }
}
