import * as cheerio from 'cheerio';
import type { RawJob, SourceAdapter } from '../src/lib/jobs/types';
import { perKeyword } from '../src/lib/sources/http';
import { arr, obj, str } from '../src/lib/sources/text';
import { curlText } from './curl';

const MODE: Record<string, string> = { REMOTE: 'Remote', HYBRID: 'Hybrid', ONSITE: 'On-site' };
const slug = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function collectJobs(node: unknown, out: Map<string, Record<string, unknown>>, depth = 0) {
  if (!node || typeof node !== 'object' || depth > 12) return;
  const record = node as Record<string, unknown>;
  if (record.__typename === 'Job' && typeof record.id === 'string' && record.title) {
    if (!out.has(record.id)) out.set(record.id, record);
    return;
  }
  for (const value of Object.values(record)) collectJobs(value, out, depth + 1);
}

export function mapGlints(html: string): RawJob[] {
  const data = cheerio.load(html)('script#__NEXT_DATA__').text();
  if (!data) throw new Error('Glints page has no __NEXT_DATA__ (layout changed or blocked)');
  const found = new Map<string, Record<string, unknown>>();
  collectJobs(JSON.parse(data), found);
  return [...found.values()]
    .filter((j) => !j.status || j.status === 'OPEN')
    .map((j) => {
      const company = obj(j.company);
      const place = obj(j.location);
      const city = arr(place.parents).find((p) => p.level === 3);
      const where = [str(place.formattedName), city && str(city.formattedName)].filter(Boolean).join(', ') || str(obj(j.country).name);
      const mode = MODE[str(j.workArrangementOption)] || '';
      const salary = arr(j.salaries)[0];
      return {
        source: 'Glints',
        title: str(j.title),
        company: str(company.brandName) || str(company.name),
        link: `https://glints.com/id/opportunities/jobs/${slug(str(j.title))}/${j.id}`,
        location: [mode, where].filter(Boolean).join(' · '),
        postedAt: str(j.createdAt) || null,
        salaryMin: Number(salary?.minAmount) || undefined,
        salaryMax: Number(salary?.maxAmount) || undefined,
        currency: str(salary?.CurrencyCode) || undefined,
        jobType: str(j.type),
        externalId: String(j.id),
      };
    });
}

export const glintsSource: SourceAdapter = {
  name: 'Glints',
  runner: 'laptop',
  fetch: (profile) =>
    perKeyword(
      profile.keywords,
      async (k) => mapGlints(await curlText(`https://glints.com/id/opportunities/jobs/explore?keyword=${encodeURIComponent(k)}&country=ID`)),
      6,
      1500,
    ),
};
