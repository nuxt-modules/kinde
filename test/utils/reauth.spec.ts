// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { parseReauthState, reauthLoginRedirect, reauthStateOrgCode, withReauthParams } from '../../src/runtime/server/utils/reauth'

const encode = (value: unknown, encoding: 'base64' | 'base64url' = 'base64') =>
  Buffer.from(JSON.stringify(value)).toString(encoding)

const reauthState = encode({ org_code: 'org_1234abcd', client_id: 'test-client-id' })

describe('parseReauthState', () => {
  it('accepts base64 and base64url', () => {
    expect(parseReauthState(reauthState)).toBe(reauthState)
    const urlSafe = encode({ org_code: 'org_1234abcd' }, 'base64url')
    expect(parseReauthState(urlSafe)).toBe(urlSafe)
  })

  it('puts back a + that arrived as a space', () => {
    expect(parseReauthState('ab c+d/e=')).toBe('ab+c+d/e=')
  })

  it('rejects anything else', () => {
    expect(parseReauthState(undefined)).toBeUndefined()
    expect(parseReauthState('')).toBeUndefined()
    expect(parseReauthState(['a'])).toBeUndefined()
    expect(parseReauthState('<script>')).toBeUndefined()
    expect(parseReauthState('a'.repeat(5000))).toBeUndefined()
  })
})

describe('reauthStateOrgCode', () => {
  it('reads the organization code', () => {
    expect(reauthStateOrgCode(reauthState)).toBe('org_1234abcd')
    expect(reauthStateOrgCode(encode({ org_code: 'org_1234abcd' }, 'base64url'))).toBe('org_1234abcd')
  })

  it('ignores a missing, empty or malformed organization code', () => {
    expect(reauthStateOrgCode(undefined)).toBeUndefined()
    expect(reauthStateOrgCode(encode({ org_code: '' }))).toBeUndefined()
    expect(reauthStateOrgCode(encode({ org_code: 'not/an/org' }))).toBeUndefined()
    expect(reauthStateOrgCode(encode({ client_id: 'x' }))).toBeUndefined()
    expect(reauthStateOrgCode(Buffer.from('not json').toString('base64'))).toBeUndefined()
  })
})

describe('withReauthParams', () => {
  it('opts every request in', () => {
    expect(withReauthParams({ audience: 'api' })).toEqual({ audience: 'api', supports_reauth: 'true' })
  })

  it('passes back the reauth state and signs in to its organization', () => {
    expect(withReauthParams({ reauth_state: reauthState })).toEqual({
      supports_reauth: 'true',
      reauth_state: reauthState,
      org_code: 'org_1234abcd',
    })
  })

  it('keeps an organization the request already chose', () => {
    expect(withReauthParams({ org_code: 'org_other', reauth_state: reauthState }).org_code).toBe('org_other')
  })

  it('drops an invalid reauth state', () => {
    expect(withReauthParams({ reauth_state: '<script>' })).toEqual({ supports_reauth: 'true' })
  })
})

describe('reauthLoginRedirect', () => {
  it('sends an expired link back to log in with its reauth state', () => {
    expect(reauthLoginRedirect({ error: 'login_link_expired', reauth_state: reauthState }, '/api/login'))
      .toBe(`/api/login?${new URLSearchParams({ reauth_state: reauthState })}`)
  })

  it('sends an expired link without a usable reauth state to a plain log in', () => {
    expect(reauthLoginRedirect({ error: 'login_link_expired' }, '/api/login')).toBe('/api/login')
    expect(reauthLoginRedirect({ error: 'LOGIN_LINK_EXPIRED', reauth_state: '<x>' }, '/api/login')).toBe('/api/login')
  })

  it('leaves other callbacks alone', () => {
    expect(reauthLoginRedirect({ code: 'abc', state: 'xyz' }, '/api/login')).toBeUndefined()
    expect(reauthLoginRedirect({ error: 'access_denied' }, '/api/login')).toBeUndefined()
  })
})
