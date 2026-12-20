/**
 * The SDK keeps the sign-in `state` only until the code is exchanged. Going back to a callback
 * URL that was already used (the browser's back button after signing in, a reload, or a
 * callback from an older tab) fails the state check with "State not found" or "State mismatch".
 * That is not a server error: a signed-in user carries on to the app, anyone else starts a
 * fresh sign-in. Any other error is left to fail, so a misconfiguration can't loop.
 */
export const isReplayedCallbackError = (error: unknown): boolean =>
  error instanceof Error && error.message.startsWith('Authentication flow:')
