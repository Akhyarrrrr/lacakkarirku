import { decodeEntities, plain, str } from './sources/text';
import type { RawJob } from './jobs/types';

type Node = Record<string, unknown>;

const isNode = (v: unknown): v is Node => typeof v === 'object' && v !== null && !Array.isArray(v);
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : v == null ? [] : [v]);
const isJobPosting = (n: Node) => list(n['@type']).includes('JobPosting');

function postings(html: string): Node[] {
  const found: Node[] = [];
  for (const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    let data: unknown;
    try {
      data = JSON.parse(m[1].trim());
    } catch {
      continue;
    }
    for (const item of list(data)) {
      if (!isNode(item)) continue;
      for (const n of [item, ...list(item['@graph'])]) if (isNode(n) && isJobPosting(n)) found.push(n);
    }
  }
  return found;
}

function place(n: Node) {
  for (const loc of [...list(n.jobLocation), ...list(n.applicantLocationRequirements)]) {
    if (!isNode(loc)) continue;
    const address = isNode(loc.address) ? loc.address : loc;
    const parts = [address.addressLocality, address.addressRegion, address.addressCountry, address.name].map(str).filter(Boolean);
    if (parts.length) return [...new Set(parts)].join(', ');
  }
  return list(n.jobLocationType).includes('TELECOMMUTE') ? 'Remote' : undefined;
}

function salary(n: Node): Pick<RawJob, 'salaryMin' | 'salaryMax' | 'currency'> {
  const base = isNode(n.baseSalary) ? n.baseSalary : null;
  const value = base && isNode(base.value) ? base.value : null;
  const num = (v: unknown) => (typeof v === 'number' && v > 0 ? v : undefined);
  return {
    salaryMin: num(value?.minValue) ?? num(value?.value),
    salaryMax: num(value?.maxValue),
    currency: str(base?.currency) || undefined,
  };
}

/** Job fields from a posting page: schema.org JobPosting first, then an og:title like "Role at Company". */
export function parseJobPosting(html: string, url: string): Partial<RawJob> | null {
  const [n] = postings(html);
  if (n) {
    const org = isNode(n.hiringOrganization) ? n.hiringOrganization : {};
    const title = str(n.title);
    if (!title) return null;
    return {
      title,
      company: str(org.name) || str(n.hiringOrganization),
      link: url,
      location: place(n),
      postedAt: str(n.datePosted) || null,
      description: plain(decodeEntities(String(n.description ?? ''))) || undefined,
      jobType: str(list(n.employmentType)[0]) || undefined,
      ...salary(n),
    };
  }
  const og = html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i)?.[1];
  const parts = og ? decodeEntities(og).split(/\s+at\s+/) : [];
  if (parts.length === 2 && parts[0].trim() && parts[1].trim()) return { title: parts[0].trim(), company: parts[1].trim(), link: url };
  return null;
}
