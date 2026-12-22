/**
 * Kinde can send an expired sign-in link (a bookmarked sign-in page, an old tab, or a sign-in
 * left open past its timeout) back to the app instead of showing its "link expired" page, when
 * the authorization request opted in with `supports_reauth=true`. It then redirects to the
 * callback with `error=login_link_expired` and `reauth_state`: base64 of
 * `{ org_code, client_id }` from the original request.
 *
 * `reauth_state` is not signed, so it is only used to choose which organization to sign in to.
 * Kinde still checks the user's membership.
 */
export const LOGIN_LINK_EXPIRED = 'login_link_expired'

const MAX_REAUTH_STATE_LENGTH = 4096
const REAUTH_STATE_PATTERN = /^[\w+/-]+={0,2}$/
const ORG_CODE_PATTERN = /^org_[A-Za-z0-9]+$/

/**
 * A `reauth_state` value, or undefined if it is missing or not base64. A `+` that was not
 * percent-encoded arrives as a space, so it is put back.
 */
export const parseReauthState = (value: unknown): string | undefined => {
  if (typeof value !== 'string' || !value || value.length > MAX_REAUTH_STATE_LENGTH) return undefined
  const normalized = value.replace(/ /g, '+')
  return REAUTH_STATE_PATTERN.test(normalized) ? normalized : undefined
}

/** The organization code in a `reauth_state`, or undefined if it has none or can't be read. */
export const reauthStateOrgCode = (reauthState: string | undefined): string | undefined => {
  if (!reauthState) return undefined
  try {
    const base64 = reauthState.replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4)
    const orgCode = JSON.parse(atob(padded))?.org_code
    return typeof orgCode === 'string' && ORG_CODE_PATTERN.test(orgCode) ? orgCode : undefined
  }
  catch {
    return undefined
  }
}

/**
 * Opts an authorization request in to expired-link recovery. On a retry it passes the
 * `reauth_state` back, so Kinde redirects to the app only once, and signs in to the
 * organization it names unless the request already chose one.
 */
export const withReauthParams = <T extends Record<string, unknown>>(authUrlParams: T): T & { supports_reauth: 'true', reauth_state?: string, org_code?: string } => {
  const { reauth_state: rawReauthState, ...rest } = authUrlParams
  const reauthState = parseReauthState(rawReauthState)
  const params: Record<string, unknown> = { ...rest, supports_reauth: 'true' }
  if (reauthState) {
    params.reauth_state = reauthState
    const orgCode = reauthStateOrgCode(reauthState)
    if (orgCode && !params.org_code) params.org_code = orgCode
  }
  return params as T & { supports_reauth: 'true', reauth_state?: string, org_code?: string }
}

/**
 * Where the callback sends an expired sign-in link: back to the login route, carrying the
 * `reauth_state` when Kinde sent a valid one. Undefined when the callback is not for an
 * expired link.
 */
export const reauthLoginRedirect = (query: Record<string, unknown>, loginPath: string): string | undefined => {
  if (typeof query.error !== 'string' || query.error.toLowerCase() !== LOGIN_LINK_EXPIRED) return undefined
  const reauthState = parseReauthState(query.reauth_state)
  return reauthState ? `${loginPath}?${new URLSearchParams({ reauth_state: reauthState })}` : loginPath
}
