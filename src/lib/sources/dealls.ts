import type { RawJob, SourceAdapter } from '../jobs/types';
import { getJson, perKeyword } from './http';
import { arr, obj, str } from './text';

const MODE: Record<string, string> = { onSite: 'On-site', remote: 'Remote', hybrid: 'Hybrid' };

export function mapDealls(payload: unknown): RawJob[] {
  return arr(obj(obj(payload).data).docs)
    .filter((j) => !j.status || j.status === 'active')
    .map((j) => {
      const company = obj(j.company);
      const where = [str(obj(j.city).name), str(obj(j.country).name)].filter(Boolean).join(', ');
      const mode = MODE[str(j.workplaceType)] || '';
      const range = obj(j.salaryRange);
      return {
        source: 'Dealls',
        title: str(j.role),
        company: str(company.name),
        link: `https://dealls.com/loker/${str(j.slug)}~${str(company.slug)}`,
        location: [mode, where].filter(Boolean).join(' · ') || 'Indonesia',
        description: arr(j.skills).map((s) => str(s.name)).filter(Boolean).join(', '),
        postedAt: str(j.publishedAt) || null,
        salaryMin: Number(range.start) || undefined,
        salaryMax: Number(range.end) || undefined,
        currency: Number(range.start) ? 'IDR' : undefined,
        externalId: str(j.id),
      };
    });
}

export const deallsSource: SourceAdapter = {
  name: 'Dealls',
  runner: 'server',
  fetch: (profile) =>
    perKeyword(profile.keywords, async (k) =>
      mapDealls(await getJson(`https://api.sejutacita.id/v1/explore-job/job?page=1&limit=50&search=${encodeURIComponent(k)}`)),
    ),
};
