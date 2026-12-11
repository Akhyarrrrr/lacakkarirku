import { lookup as dnsLookup } from 'node:dns/promises';
import { isIP } from 'node:net';

function v4Private([a, b]: number[]): boolean {
  return (
    a === 0 || a === 10 || a === 127 || a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168)
  );
}

/** Expands an IPv6 address (any notation, incl. a trailing dotted IPv4) into 8 16-bit groups. */
function v6Groups(address: string): number[] | null {
  let text = address.toLowerCase();
  const dotted = text.match(/(\d+\.\d+\.\d+\.\d+)$/)?.[1];
  if (dotted) {
    const [a, b, c, d] = dotted.split('.').map(Number);
    text = text.slice(0, -dotted.length) + `${((a << 8) | b).toString(16)}:${((c << 8) | d).toString(16)}`;
  }
  const [head, tail] = text.split('::');
  const left = head ? head.split(':') : [];
  const right = tail ? tail.split(':') : [];
  const fill = text.includes('::') ? 8 - left.length - right.length : 0;
  const groups = [...left, ...Array(fill).fill('0'), ...right].map((g) => parseInt(g, 16));
  return groups.length === 8 && groups.every((g) => g >= 0 && g <= 0xffff) ? groups : null;
}

export function isPrivateIp(host: string): boolean {
  const address = host.replace(/^\[|\]$/g, '');
  if (isIP(address) === 4) return v4Private(address.split('.').map(Number));
  if (isIP(address) !== 6) return false;
  const g = v6Groups(address);
  if (!g) return true;
  const embedded = (hi: number, lo: number) => v4Private([hi >> 8, hi & 0xff, lo >> 8, lo & 0xff]);
  if (g.slice(0, 5).every((x) => x === 0) && (g[5] === 0xffff || g[5] === 0)) {
    return g[5] === 0 && g[6] === 0 && g[7] <= 1 ? true : embedded(g[6], g[7]); // ::, ::1, ::ffff:v4, ::v4
  }
  if (g[0] === 0x64 && g[1] === 0xff9b) return embedded(g[6], g[7]); // NAT64
  if (g[0] === 0x2002) return embedded(g[1], g[2]); // 6to4
  return (g[0] & 0xfe00) === 0xfc00 || (g[0] & 0xffc0) === 0xfe80 || (g[0] & 0xff00) === 0xff00;
}

/** True for public http(s) URLs on the default port; false for local, private, metadata and non-web targets. */
export function isSafeUrl(url: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password || parsed.port) return false;
  const host = parsed.hostname.toLowerCase();
  if (host === 'localhost' || /\.(localhost|local|internal)$/.test(host) || (!host.includes('.') && !host.includes(':'))) return false;
  return !isPrivateIp(host);
}

export type Lookup = (host: string) => Promise<{ address: string; family: number }[]>;
const systemLookup: Lookup = (host) => dnsLookup(host, { all: true });

/**
 * Resolves the URL's host and throws when it is unsafe or any address is private.
 * shortcut: the check and the later connect resolve separately (DNS rebinding window); pin the socket to the checked IP if links ever come from strangers.
 */
export async function assertPublicHost(url: string, lookup: Lookup = systemLookup): Promise<void> {
  if (!isSafeUrl(url)) throw new Error('unsafe url');
  const host = new URL(url).hostname.replace(/^\[|\]$/g, '');
  const addresses = isIP(host) ? [{ address: host, family: isIP(host) }] : await lookup(host);
  if (!addresses.length || addresses.some((a) => isPrivateIp(a.address))) throw new Error(`${host} resolves to a private address`);
}
