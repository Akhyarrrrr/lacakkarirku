import type { RawJob, SourceAdapter } from '../jobs/types';
import { getJson, perKeyword } from './http';
import { arr, obj, plain, str } from './text';

export function mapHimalayas(payload: unknown): RawJob[] {
  return arr(obj(payload).jobs).map((j) => {
    const all = Array.isArray(j.locationRestrictions) ? j.locationRestrictions.map(String) : [];
    const places = all.includes('Indonesia') ? ['Indonesia', ...all.filter((p) => p !== 'Indonesia')] : all;
    return {
      source: 'Himalayas',
      title: str(j.title),
      company: str(j.companyName),
      link: str(j.applicationLink) || str(j.guid),
      location: places.length ? `Remote (${places.slice(0, 6).join(', ')})` : 'Remote - Worldwide',
      description: plain(j.description || j.excerpt),
      postedAt: typeof j.pubDate === 'number' ? new Date(j.pubDate * 1000) : null,
      salaryMin: Number(j.minSalary) || undefined,
      salaryMax: Number(j.maxSalary) || undefined,
      currency: str(j.currency) || undefined,
      jobType: str(j.employmentType),
    };
  });
}

export const himalayasSource: SourceAdapter = {
  name: 'Himalayas',
  runner: 'server',
  fetch: (profile) =>
    perKeyword(profile.keywords, async (k) =>
      mapHimalayas(await getJson(`https://himalayas.app/jobs/api/search?q=${encodeURIComponent(k)}`)),
    ),
};
