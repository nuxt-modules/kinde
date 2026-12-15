// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { rebaseOntoPreview, resolvePreviewRedirects } from '../../src/runtime/server/utils/preview'

const config = { redirectURL: 'https://app.example.com/auth/callback' }

describe('resolvePreviewRedirects', () => {
  it('does nothing without preview hosts', () => {
    expect(resolvePreviewRedirects(new URL('https://pr-1.app.workers.dev/'), '', config)).toBeNull()
    expect(resolvePreviewRedirects(new URL('https://pr-1.app.workers.dev/'), undefined, config)).toBeNull()
  })

  it('matches a suffix entry and keeps the callback path', () => {
    expect(resolvePreviewRedirects(new URL('https://pr-1.app.workers.dev/api/login'), '.workers.dev', config)).toEqual({
      origin: 'https://pr-1.app.workers.dev',
      redirectURL: 'https://pr-1.app.workers.dev/auth/callback',
      logoutRedirectURL: 'https://pr-1.app.workers.dev',
    })
  })

  it('matches exact hosts from a list or a comma-separated string', () => {
    const url = new URL('https://staging.example.com/api/login')
    expect(resolvePreviewRedirects(url, ['staging.example.com'], config)?.origin).toBe('https://staging.example.com')
    expect(resolvePreviewRedirects(url, 'preview.example.com, staging.example.com', config)?.origin).toBe('https://staging.example.com')
  })

  it('keeps the port for local hosts', () => {
    expect(resolvePreviewRedirects(new URL('http://localhost:4000/api/login'), 'localhost:4000', config)?.redirectURL)
      .toBe('http://localhost:4000/auth/callback')
  })

  it('ignores hosts that are not listed', () => {
    expect(resolvePreviewRedirects(new URL('https://app.example.com/'), '.workers.dev', config)).toBeNull()
    expect(resolvePreviewRedirects(new URL('https://workers.dev.evil.com/'), '.workers.dev', config)).toBeNull()
  })
})

describe('rebaseOntoPreview', () => {
  const preview = resolvePreviewRedirects(new URL('https://pr-1.app.workers.dev/'), '.workers.dev', config)

  it('moves an absolute URL onto the preview origin', () => {
    expect(rebaseOntoPreview('https://app.example.com/dashboard?x=1', preview)).toBe('https://pr-1.app.workers.dev/dashboard?x=1')
  })

  it('leaves paths and non-preview requests alone', () => {
    expect(rebaseOntoPreview('/dashboard', preview)).toBe('/dashboard')
    expect(rebaseOntoPreview('https://app.example.com/', null)).toBe('https://app.example.com/')
  })
})
