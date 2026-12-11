import type { NormalizedJob, RawJob, RemoteScope, WorkMode } from './types';

const COMPANY_SUFFIXES = new Set(['pt', 'tbk', 'inc', 'ltd', 'llc', 'corp', 'co', 'gmbh', 'limited', 'indonesia']);
const TRACKING_PARAMS = new Set(['refid', 'trackingid', 'trk', 'position', 'pagenum']);

function fold(text: string) {
  return text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

function normCompany(company: string) {
  return fold(company)
    .replace(/[^a-z0-9 ]+/g, ' ')
    .split(/\s+/)
    .filter((word) => word && !COMPANY_SUFFIXES.has(word))
    .join(' ');
}

export function normTitle(title: string) {
  return fold(title)
    .replace(/\(.*?\)|\[.*?\]/g, ' ')
    .split(/\s[-–|]\s/)[0]
    .replace(/front[\s-]end/g, 'frontend')
    .replace(/full[\s-]stack/g, 'fullstack')
    .replace(/back[\s-]end/g, 'backend')
    .replace(/[^a-z0-9.+# ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function fingerprint(company: string, title: string): string {
  return `${normCompany(company)}|${normTitle(title)}`;
}

const REMOTE = /\b(remote|wfh|wfa|work from home|work from anywhere|kerja dari rumah|anywhere)\b/;
const INDONESIA = /\b(indonesia|jakarta|bandung|surabaya|yogyakarta|jogja|bali|medan|semarang|banda aceh)\b/;
const RESTRICTED =
  /\b(us|usa|u\.s\.|united states|eu|europe|uk|canada|latam|north america|americas)[- ](only|residents?)\b|\bemea\b|\bonly in the (us|eu|uk)\b|\bmust (be|reside|live)( based| located)? in the (us|usa|uk|eu|united states)\b/;
const WORLDWIDE = /\b(worldwide|anywhere in the world|global|all countries|apac|asia)\b/;
const ELSEWHERE =
  /(^|[^a-z])(u\.s\.?|usa|us|united states|americas?|north america|latam|latin america|europe|eu|uk|united kingdom|canada|germany|france|spain|portugal|netherlands|poland|ireland|mexico|brazil|argentina|colombia|australia|new zealand|japan|singapore|india|philippines)([^a-z]|$)/;

export function detectRemoteScope(text: string): RemoteScope {
  const t = fold(text);
  if (RESTRICTED.test(t)) return 'restricted';
  if (REMOTE.test(t) && INDONESIA.test(t)) return 'indonesia';
  if (WORLDWIDE.test(t)) return 'worldwide';
  if (REMOTE.test(t) && (ELSEWHERE.test(t) || /remote\s*\([^)]+\)/.test(t))) return 'restricted';
  return 'unknown';
}

export function detectWorkMode(text: string): WorkMode {
  const t = fold(text);
  if (/\bhybrid\b/.test(t)) return 'hybrid';
  if (REMOTE.test(t)) return 'remote';
  if (/\b(on[- ]?site|office|kantor|wfo|in-office)\b/.test(t)) return 'onsite';
  return 'unknown';
}

export function cleanLink(url: string): string {
  try {
    const parsed = new URL(url);
    for (const key of [...parsed.searchParams.keys()]) {
      if (key.toLowerCase().startsWith('utm_') || TRACKING_PARAMS.has(key.toLowerCase())) parsed.searchParams.delete(key);
    }
    return parsed.toString();
  } catch {
    return url;
  }
}

function toDate(value: RawJob['postedAt']): Date | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function normalizeJob(raw: RawJob): NormalizedJob | null {
  const title = raw.title?.trim();
  const company = raw.company?.trim();
  const link = raw.link?.trim();
  if (!title || !company || !link) return null;
  try {
    if (!['http:', 'https:'].includes(new URL(link).protocol)) return null;
  } catch {
    return null;
  }
  const location = raw.location?.trim() || '';
  return {
    source: raw.source,
    title,
    company,
    link: cleanLink(link),
    location,
    description: raw.description?.trim() || '',
    postedAt: toDate(raw.postedAt),
    fingerprint: fingerprint(company, title),
    remoteScope: detectRemoteScope(`${location} ${title}`),
    workMode: detectWorkMode(`${location} ${title} ${raw.jobType || ''}`),
    externalId: raw.externalId || null,
    salaryMin: raw.salaryMin ?? null,
    salaryMax: raw.salaryMax ?? null,
    currency: raw.currency || null,
  };
}
