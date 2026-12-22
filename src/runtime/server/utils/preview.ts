export type PreviewRedirects = {
  /** The preview deployment's origin, for example `https://feature-x.my-app.workers.dev`. */
  origin: string
  redirectURL: string
  logoutRedirectURL: string
}

/**
 * Preview deployments (for example Cloudflare `*.workers.dev`, Vercel or Netlify previews)
 * are served from a different host than the configured `redirectURL`, so Kinde always sent
 * the sign-in round trip back to production and a preview could never get a session.
 *
 * When the request's host is on the `previewAuthHosts` list, the callback and logout URLs
 * use that host instead. An entry with a leading dot (`.workers.dev`) matches any host
 * ending in it; anything else must match exactly. Kinde still checks the callback against
 * the application's allowed callback URLs, so each preview host's callback must be added
 * there too.
 */
export function resolvePreviewRedirects(
  requestURL: URL,
  previewAuthHosts: string | string[] | undefined,
  config: { redirectURL: string },
): PreviewRedirects | null {
  const entries = (Array.isArray(previewAuthHosts) ? previewAuthHosts : String(previewAuthHosts ?? '').split(','))
    .map(entry => entry.trim().toLowerCase())
    .filter(Boolean)
  if (!entries.length) return null

  const host = requestURL.host.toLowerCase()
  const hostname = requestURL.hostname.toLowerCase()
  const matches = entries.some(entry => entry.startsWith('.')
    ? hostname.endsWith(entry)
    : host === entry || hostname === entry)
  if (!matches) return null

  let callbackPath = '/api/callback'
  try {
    callbackPath = new URL(config.redirectURL).pathname
  }
  catch {
    // keep the default callback path
  }
  const origin = requestURL.origin
  return {
    origin,
    redirectURL: `${origin}${callbackPath}`,
    logoutRedirectURL: origin,
  }
}

/** Moves an absolute redirect target (such as the configured `postLoginRedirectURL`) onto the preview's origin. */
export function rebaseOntoPreview(target: string, preview: PreviewRedirects | null): string {
  if (!preview) return target
  try {
    const url = new URL(target)
    return `${preview.origin}${url.pathname}${url.search}${url.hash}`
  }
  catch {
    return target
  }
}
