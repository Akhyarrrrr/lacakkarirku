import type { RawJob, SourceAdapter } from '../jobs/types';
import { getJson, perKeyword } from './http';
import { remoteLocation } from './remote-location';
import { arr, obj, plain, str } from './text';

export function mapJobicy(payload: unknown): RawJob[] {
  return arr(obj(payload).jobs).map((j) => ({
    source: 'Jobicy',
    title: str(j.jobTitle),
    company: str(j.companyName),
    link: str(j.url),
    location: remoteLocation(str(j.jobGeo)),
    description: plain(j.jobDescription || j.jobExcerpt),
    postedAt: str(j.pubDate) || null,
    jobType: Array.isArray(j.jobType) ? String(j.jobType[0] ?? '') : str(j.jobType),
    externalId: String(j.id ?? ''),
  }));
}

export const jobicySource: SourceAdapter = {
  name: 'Jobicy',
  runner: 'server',
  fetch: (profile) =>
    perKeyword(profile.keywords, async (k) =>
      mapJobicy(await getJson(`https://jobicy.com/api/v2/remote-jobs?count=50&tag=${encodeURIComponent(k)}`)),
    ),
};
