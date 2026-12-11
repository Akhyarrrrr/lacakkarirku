const PUBLIC_PREFIXES = ['/sign-in', '/sign-up', '/forgot-password', '/reset-password', '/demo', '/api/auth/', '/api/cron/', '/api/ingest/', '/api/demo'];

export type GateResult = 'next' | 'unauthorized' | { signIn: string | null };

/** What the proxy does with a request: let it through, answer 401 (APIs), or send it to sign-in (pages). */
export function gate(path: string, search: string, hasSession: boolean): GateResult {
  if (hasSession || path === '/' || PUBLIC_PREFIXES.some((prefix) => path.startsWith(prefix))) return 'next';
  if (path.startsWith('/api/')) return 'unauthorized';
  return { signIn: path === '/dashboard' || path.startsWith('/dashboard/') ? path + search : null };
}
