import { decodeEntities } from './sources/text';
import type { RawJob } from './jobs/types';

// Alert emails carry one-time login tokens in their links, so only these query keys survive.
const KEEP_KEYS = new Set(['jk', 'id', 'jobid', 'job_id', 'gh_jid', 'vjk']);
const WRAPPER_KEYS = ['q', 'url', 'u', 'redirect', 'target', 'dest', 'destination'];

function unwrap(url: URL): URL {
  for (const key of WRAPPER_KEYS) {
    const inner = url.searchParams.get(key);
    if (inner && /^https?:\/\//i.test(inner)) {
      try {
        return unwrap(new URL(inner));
      } catch {
        // not a real URL, keep the outer one
      }
    }
  }
  return url;
}

/** One canonical form per job link, so the same posting from an email and a collector compares equal. */
export function canonicalJobUrl(href: string): string | null {
  let url: URL;
  try {
    url = unwrap(new URL(decodeEntities(href.trim())));
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  const linkedin = url.hostname.endsWith('linkedin.com') && url.pathname.match(/\/jobs\/view\/(?:[^/]*-)?(\d{6,})/);
  if (linkedin) return `https://www.linkedin.com/jobs/view/${linkedin[1]}`;
  for (const key of [...url.searchParams.keys()]) if (!KEEP_KEYS.has(key.toLowerCase())) url.searchParams.delete(key);
  url.hash = '';
  url.protocol = 'https:';
  return url.toString().replace(/\/(?=$|\?)/, '');
}

/** Absolute http(s) links in an email, cleaned, in order, without repeats. */
export function anchorUrls(html: string): string[] {
  const out = new Set<string>();
  for (const m of html.matchAll(/<a\b[^>]*\bhref\s*=\s*["']([^"']+)["']/gi)) {
    const url = canonicalJobUrl(m[1]);
    if (url) out.add(url);
  }
  return [...out];
}

/** Drops jobs whose link is not one of the email's own anchors (the model must not invent links). */
export function keepKnownLinks(jobs: RawJob[], anchors: string[]): RawJob[] {
  const known = new Set(anchors);
  return jobs.flatMap((job) => {
    const link = job.link ? canonicalJobUrl(job.link) : null;
    return link && known.has(link) ? [{ ...job, link }] : [];
  });
}

const SENDERS: [RegExp, string][] = [
  [/linkedin\.com/i, 'LinkedIn'],
  [/jobstreet\./i, 'JobStreet'],
  [/glints\./i, 'Glints'],
  [/indeed\./i, 'Indeed'],
  [/kitalulus\./i, 'KitaLulus'],
  [/dealls\.|sejutacita\./i, 'Dealls'],
  [/kalibrr\./i, 'Kalibrr'],
];

export function sourceFromSender(from: string): string {
  return SENDERS.find(([re]) => re.test(from))?.[1] ?? 'Email';
}
