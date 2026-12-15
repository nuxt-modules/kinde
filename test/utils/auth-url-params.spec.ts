// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { authUrlParamsFromQuery } from '../../src/runtime/server/utils/auth-url-params'

describe('authUrlParamsFromQuery', () => {
  it('passes on the parameters links send', () => {
    expect(authUrlParamsFromQuery({
      org_code: 'org_123',
      lang: 'fr',
      login_hint: 'someone@example.com',
      connection_id: 'conn_1',
      is_create_org: 'true',
      org_name: 'Acme',
      plan_interest: 'pro',
    })).toEqual({
      org_code: 'org_123',
      lang: 'fr',
      login_hint: 'someone@example.com',
      connection_id: 'conn_1',
      is_create_org: 'true',
      org_name: 'Acme',
      plan_interest: 'pro',
    })
  })

  it('drops parameters the SDK and module set', () => {
    expect(authUrlParamsFromQuery({
      redirect_uri: 'https://evil.example.com/callback',
      client_id: 'other-client',
      response_type: 'token',
      scope: 'openid offline',
      state: 'x',
      nonce: 'n',
      code_challenge: 'c',
      code_challenge_method: 'plain',
      response_mode: 'form_post',
      audience: 'https://evil.example.com/api',
      postLoginRedirectURL: '/dashboard',
      org_code: 'org_123',
    })).toEqual({ org_code: 'org_123' })
  })

  it('drops repeated parameters', () => {
    expect(authUrlParamsFromQuery({ org_code: ['a', 'b'], lang: 'en' })).toEqual({ lang: 'en' })
  })
})
