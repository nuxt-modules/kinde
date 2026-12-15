/**
 * `postLoginRedirectURL` comes from the query string and is redirected to once sign-in
 * completes, so taking it as-is makes the login endpoints an open redirect. Only accept a
 * path on this site, or an absolute URL with the same origin as the request (returned as a
 * path). Anything else, including protocol-relative `//host` URLs and backslash tricks that
 * browsers normalise to `//`, is dropped.
 */
export function safeRedirectPath(value: unknown, origin: string): string | undefined {
  if (typeof value !== 'string' || !value || value.includes('\\')) return undefined
  if (value.startsWith('/')) {
    return value.startsWith('//') ? undefined : value
  }
  let url: URL
  try {
    url = new URL(value)
  }
  catch {
    return undefined
  }
  if (url.origin !== origin) return undefined
  return `${url.pathname}${url.search}${url.hash}`
}
