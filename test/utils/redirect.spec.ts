// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { safeRedirectPath } from '../../src/runtime/server/utils/redirect'

const origin = 'https://app.example.com'

describe('safeRedirectPath', () => {
  it('keeps a path on this site', () => {
    expect(safeRedirectPath('/dashboard?tab=1#top', origin)).toBe('/dashboard?tab=1#top')
  })

  it('turns a same-origin URL into a path', () => {
    expect(safeRedirectPath('https://app.example.com/account?x=1', origin)).toBe('/account?x=1')
  })

  it.each([
    'https://evil.example.com/',
    'http://app.example.com/account',
    '//evil.example.com',
    '/\\evil.example.com',
    '\\\\evil.example.com',
    'javascript:alert(1)',
    'dashboard',
    '',
  ])('rejects %s', (value) => {
    expect(safeRedirectPath(value, origin)).toBeUndefined()
  })

  it('rejects values that are not strings', () => {
    expect(safeRedirectPath(['/a', '/b'], origin)).toBeUndefined()
    expect(safeRedirectPath(undefined, origin)).toBeUndefined()
  })
})
