import { assertPublicHost, type Lookup } from './safe-url';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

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
  const { timeoutMs = 10_000, maxBytes = 2_000_000, fetchImpl = fetch, lookup } = opts;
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
