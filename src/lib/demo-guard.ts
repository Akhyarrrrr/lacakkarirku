// The demo is one shared account: visitors may use the app, never change or inspect the account itself.
const ACCOUNT_PATHS = new Set([
  '/change-password', '/change-email', '/update-user', '/delete-user', '/set-password',
  '/list-sessions', '/revoke-session', '/revoke-sessions', '/revoke-other-sessions',
  '/list-accounts', '/link-social', '/unlink-account',
]);
const RESET_PATHS = new Set(['/request-password-reset', '/forget-password', '/send-verification-email']);

export function demoMayNot(path: string, who: { sessionEmail?: string; bodyEmail?: string }, demoEmail: string): boolean {
  const demo = demoEmail.trim().toLowerCase();
  if (!demo) return false;
  if (ACCOUNT_PATHS.has(path)) return who.sessionEmail?.trim().toLowerCase() === demo;
  if (RESET_PATHS.has(path)) return who.bodyEmail?.trim().toLowerCase() === demo;
  return false;
}

/** True when a POST comes from this site's own page (blocks login CSRF into the demo account). */
export function sameOriginPost(headers: Headers, appUrl: string): boolean {
  const origin = headers.get('origin');
  if (origin) {
    try {
      return new URL(origin).origin === new URL(appUrl).origin;
    } catch {
      return false;
    }
  }
  return headers.get('sec-fetch-site') === 'same-origin';
}
