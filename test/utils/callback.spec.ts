// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { isReplayedCallbackError } from '../../src/runtime/server/utils/callback'

describe('isReplayedCallbackError', () => {
  it('recognises the state check failing', () => {
    expect(isReplayedCallbackError(new Error('Authentication flow: Received: abc | Expected: State not found'))).toBe(true)
    expect(isReplayedCallbackError(new Error('Authentication flow: State mismatch. Received: abc | Expected: def'))).toBe(true)
  })

  it('leaves other errors alone', () => {
    expect(isReplayedCallbackError(new Error('Authorization server reported an error: access_denied'))).toBe(false)
    expect(isReplayedCallbackError(new Error('invalid_grant'))).toBe(false)
    expect(isReplayedCallbackError('Authentication flow: not an Error')).toBe(false)
    expect(isReplayedCallbackError(undefined)).toBe(false)
  })
})
