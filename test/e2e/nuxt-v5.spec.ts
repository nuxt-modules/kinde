// @vitest-environment node
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { setup, $fetch, fetch } from '@nuxt/test-utils/e2e'

describe('nuxt 5', async () => {
  await setup({
    rootDir: fileURLToPath(new URL('../fixtures/v5', import.meta.url)),
  })

  it('renders the logged out state', async () => {
    const html = await $fetch<string>('/')
    expect(html).toContain('logged out')
    expect(html).toContain('href="/api/login"')
    expect(html).toContain('href="/api/register?is_create_org=false"')
  })

  it('exposes the kinde context to server routes', async () => {
    expect(await $fetch('/api/me')).toEqual({ authenticated: false })
  })

  it('responds to the health endpoint', async () => {
    expect(await $fetch('/api/health')).toMatchObject({
      apiPath: 'https://example.kinde.com',
      clientID: 'test-client-id',
      redirectURL: 'http://localhost:3000/api/callback',
    })
  })

  it('redirects to kinde to log in', async () => {
    const res = await fetch('/api/login?org_code=123', { redirect: 'manual' })
    expect(res.status).toBe(302)
    const location = new URL(res.headers.get('location')!)
    expect(location.origin + location.pathname).toBe('https://example.kinde.com/oauth2/auth')
    expect(location.searchParams.get('client_id')).toBe('test-client-id')
    expect(location.searchParams.get('org_code')).toBe('123')
    expect(res.headers.getSetCookie().some(cookie => cookie.startsWith('ac-state-key='))).toBe(true)
  })

  it('opts log in and register in to expired link recovery', async () => {
    for (const path of ['/api/login', '/api/register']) {
      const res = await fetch(path, { redirect: 'manual' })
      const location = new URL(res.headers.get('location')!)
      expect(location.searchParams.get('supports_reauth')).toBe('true')
      expect(location.searchParams.has('reauth_state')).toBe(false)
    }
  })

  it('retries an expired link in the organization it was for', async () => {
    const reauthState = Buffer.from(JSON.stringify({ org_code: 'org_1234abcd', client_id: 'test-client-id' })).toString('base64')
    const callback = await fetch(`/api/callback?${new URLSearchParams({ error: 'login_link_expired', reauth_state: reauthState })}`, { redirect: 'manual' })
    expect(callback.status).toBe(302)
    expect(callback.headers.get('location')).toBe(`/api/login?${new URLSearchParams({ reauth_state: reauthState })}`)

    const login = await fetch(callback.headers.get('location')!, { redirect: 'manual' })
    expect(login.status).toBe(302)
    const location = new URL(login.headers.get('location')!)
    expect(location.searchParams.get('supports_reauth')).toBe('true')
    expect(location.searchParams.get('reauth_state')).toBe(reauthState)
    expect(location.searchParams.get('org_code')).toBe('org_1234abcd')
  })

  it('sends an expired link without a reauth state to log in', async () => {
    const res = await fetch('/api/callback?error=login_link_expired', { redirect: 'manual' })
    expect(res.status).toBe(302)
    expect(res.headers.get('location')).toBe('/api/login')
  })

  it('redirects to kinde to register', async () => {
    const res = await fetch('/api/register', { redirect: 'manual' })
    expect(res.status).toBe(302)
    const location = new URL(res.headers.get('location')!)
    expect(location.origin + location.pathname).toBe('https://example.kinde.com/oauth2/auth')
    expect(location.searchParams.get('start_page')).toBe('registration')
  })

  it('redirects to kinde to log out and clears the session', async () => {
    const res = await fetch('/api/logout', { redirect: 'manual' })
    expect(res.status).toBe(302)
    expect(res.headers.get('location')).toBe('https://example.kinde.com/logout?redirect=http://localhost:3000')
    expect(res.headers.getSetCookie()).toContainEqual(expect.stringMatching(/^access_token=;/))
  })

  it('rejects the callback without a pending login', async () => {
    const res = await fetch('/api/callback', { redirect: 'manual' })
    expect(res.status).toBe(500)
  })

  it('rejects the portal without an active session', async () => {
    const res = await fetch('/api/portal', { redirect: 'manual' })
    expect(res.status).toBe(500)
  })

  it('checks access against route rules', async () => {
    expect(await $fetch('/api/access', { method: 'POST', body: { path: '/public' } })).toEqual({ access: true })
    expect(await $fetch('/api/access', { method: 'POST', body: { path: '/protected' } })).toEqual({
      access: false,
      redirectUrl: '/api/login',
      external: true,
    })
  })

  it('redirects protected pages to log in', async () => {
    const res = await fetch('/protected', { redirect: 'manual' })
    expect(res.status).toBe(302)
    expect(res.headers.get('location')).toBe('/api/login')
  })
})
