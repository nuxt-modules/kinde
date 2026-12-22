import { createKindeServerClient, GrantType } from '@kinde-oss/kinde-typescript-sdk'
import type { ACClient } from '@kinde-oss/kinde-typescript-sdk'
import { getRequestURL } from 'h3'
// @ts-expect-error virtual file
import { version as frameworkVersion } from 'kinde-version.mjs'
import { resolvePreviewRedirects, type PreviewRedirects } from './preview'
import { useRuntimeConfig } from '#imports'

let kindeClient: ACClient

function createClient(overrides?: PreviewRedirects | null) {
  const config = useRuntimeConfig()
  return createKindeServerClient(GrantType.AUTHORIZATION_CODE, {
    authDomain: config.kinde.authDomain,
    clientId: config.kinde.clientId,
    clientSecret: config.kinde.clientSecret,
    logoutRedirectURL: overrides?.logoutRedirectURL ?? config.kinde.logoutRedirectURL,
    redirectURL: overrides?.redirectURL ?? config.kinde.redirectURL,
    framework: 'Nuxt',
    frameworkVersion,
  })
}

export const getKindeClient = () => {
  if (kindeClient) return kindeClient
  kindeClient = createClient()
  return kindeClient
}

/**
 * The client for this request. On a host listed in `previewAuthHosts` it sends the sign-in
 * round trip back to that host; everywhere else it's the shared client.
 */
export const getKindeClientForEvent = (event: Parameters<typeof getRequestURL>[0]) => {
  const config = useRuntimeConfig()
  const preview = resolvePreviewRedirects(getRequestURL(event), config.kinde.previewAuthHosts, config.kinde)
  return { client: preview ? createClient(preview) : getKindeClient(), preview }
}
