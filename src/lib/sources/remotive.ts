import type { RawJob, SourceAdapter } from '../jobs/types';
import { filterByProfile } from './filter';
import { getJson } from './http';
import { remoteLocation } from './remote-location';
import { arr, obj, plain, str } from './text';

export function mapRemotive(payload: unknown): RawJob[] {
  return arr(obj(payload).jobs).map((j) => ({
    source: 'Remotive',
    title: str(j.title),
    company: str(j.company_name),
    link: str(j.url),
    location: remoteLocation(str(j.candidate_required_location)),
    description: plain(j.description),
    postedAt: str(j.publication_date) ? `${str(j.publication_date)}Z` : null,
    jobType: str(j.job_type),
    externalId: String(j.id ?? ''),
  }));
}

// Remotive asks for at most 4 calls a day, so one category call per run, filtered locally.
export const remotiveSource: SourceAdapter = {
  name: 'Remotive',
  runner: 'server',
  fetch: async (profile) =>
    filterByProfile(mapRemotive(await getJson('https://remotive.com/api/remote-jobs?category=software-dev')), profile),
};
