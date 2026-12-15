/**
 * Parameters the Kinde SDK sets itself, or that come from the module's config. The login
 * and register endpoints used to forward every query parameter into the authorize URL, so
 * a crafted link could add a second `redirect_uri`, `client_id` or `response_type`, or
 * replace the configured `audience`. `postLoginRedirectURL` is handled by the module and
 * isn't meant for Kinde.
 */
const RESERVED_PARAMS = new Set([
  'audience',
  'client_id',
  'code_challenge',
  'code_challenge_method',
  'nonce',
  'postLoginRedirectURL',
  'redirect_uri',
  'response_mode',
  'response_type',
  'scope',
  'state',
])

/**
 * The query parameters to pass on to Kinde's authorize URL: everything `<LoginLink>` and
 * `<RegisterLink>` can send (`org_code`, `lang`, `login_hint`, `connection_id`, custom
 * `authUrlParams` and so on), without the reserved OAuth parameters above or repeated values.
 */
export function authUrlParamsFromQuery(query: Record<string, unknown>): Record<string, string> {
  const params: Record<string, string> = {}
  for (const [key, value] of Object.entries(query)) {
    if (RESERVED_PARAMS.has(key) || typeof value !== 'string') continue
    params[key] = value
  }
  return params
}
