import http from 'node:http';
import https from 'node:https';
import type { LookupOptions } from 'node:dns';
import { Readable } from 'node:stream';
import { assertPublicHost, isPrivateIp, systemLookup, type Lookup } from './safe-url';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

type LookupCallback = (err: Error | null, address?: string | { address: string; family: number }[], family?: number) => void;

/** A socket lookup that refuses private addresses, so the address checked is the address connected to (no DNS rebinding window). */
export function guardedLookup(resolve: Lookup = systemLookup) {
  return (hostname: string, options: LookupOptions, callback: LookupCallback) => {
    resolve(hostname).then(
      (addresses) => {
        if (!addresses.length || addresses.some((a) => isPrivateIp(a.address))) {
          return callback(new Error(`${hostname} resolves to a private address`));
        }
        if (options?.all) callback(null, addresses);
        else callback(null, addresses[0].address, addresses[0].family);
      },
      (err: Error) => callback(err),
    );
  };
}

/** fetch() on node:http(s) with the guarded lookup; returns a web Response so callers stay the same. */
function guardedFetch(lookup: Lookup): typeof fetch {
  return ((input: string | URL | Request, init?: RequestInit) =>
    new Promise<Response>((resolve, reject) => {
      const url = new URL(String(input));
      const client = url.protocol === 'https:' ? https : http;
      const req = client.request(
        url,
        {
          method: 'GET',
          headers: { ...(init?.headers as Record<string, string>), 'Accept-Encoding': 'identity' },
          lookup: guardedLookup(lookup) as never,
          signal: init?.signal ?? undefined,
        },
        (res) => {
          const headers = new Headers();
          for (const [key, value] of Object.entries(res.headers)) if (typeof value === 'string') headers.set(key, value);
          const status = res.statusCode ?? 502;
          const body = status === 204 || status === 304 ? null : (Readable.toWeb(res) as ReadableStream);
          resolve(new Response(body, { status, headers }));
        },
      );
      req.on('error', reject);
      req.end();
    })) as typeof fetch;
}

type Options = { timeoutMs?: number; maxBytes?: number; fetchImpl?: typeof fetch; lookup?: Lookup };

async function readCapped(res: Response, maxBytes: number) {
  if (!res.body) return '';
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      throw new Error('page too large');
    }
    chunks.push(value);
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}

/** GET a user- or feed-supplied URL: every redirect hop must resolve to a public host, and the body is capped. */
export async function fetchPublicHtml(url: string, opts: Options = {}): Promise<string> {
  const { timeoutMs = 10_000, maxBytes = 2_000_000, lookup = systemLookup, fetchImpl = guardedFetch(lookup) } = opts;
  const signal = AbortSignal.timeout(timeoutMs);
  for (let hop = 0; hop < 5; hop++) {
    await assertPublicHost(url, lookup);
    const res = await fetchImpl(url, { headers: { 'User-Agent': UA, Accept: 'text/html' }, redirect: 'manual', signal });
    const next = res.headers.get('location');
    if (res.status >= 300 && res.status < 400 && next) {
      url = new URL(next, url).toString();
      continue;
    }
    if (!res.ok) throw new Error(`${new URL(url).hostname} answered ${res.status}`);
    return readCapped(res, maxBytes);
  }
  throw new Error('too many redirects');
}
