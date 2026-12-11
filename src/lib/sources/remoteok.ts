import type { RawJob, SourceAdapter } from '../jobs/types';
import { filterByProfile } from './filter';
import { getJson } from './http';
import { remoteLocation } from './remote-location';
import { arr, plain, str } from './text';

export function mapRemoteOK(payload: unknown): RawJob[] {
  return arr(payload)
    .filter((j) => j.id && j.position)
    .map((j) => ({
      source: 'RemoteOK',
      title: str(j.position),
      company: str(j.company),
      link: str(j.url) || str(j.apply_url),
      location: remoteLocation(str(j.location)),
      description: plain(j.description),
      postedAt: str(j.date) || null,
      salaryMin: Number(j.salary_min) || undefined,
      salaryMax: Number(j.salary_max) || undefined,
      currency: Number(j.salary_min) ? 'USD' : undefined,
      externalId: String(j.id),
    }));
}

export const remoteOkSource: SourceAdapter = {
  name: 'RemoteOK',
  runner: 'server',
  fetch: async (profile) => filterByProfile(mapRemoteOK(await getJson('https://remoteok.com/api')), profile),
};
