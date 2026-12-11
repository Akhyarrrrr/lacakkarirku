import { normTitle } from '../jobs/normalize';
import type { RawJob, SearchProfile } from '../jobs/types';

const key = (text: string) => normTitle(text);

export function filterByProfile(jobs: RawJob[], profile: SearchProfile): RawJob[] {
  const keywords = profile.keywords.map(key).filter(Boolean);
  const excluded = profile.excludeKeywords.map(key).filter(Boolean);
  return jobs.filter((job) => {
    const title = key(job.title);
    if (excluded.some((word) => title.includes(word))) return false;
    return keywords.some((word) => title.includes(word));
  });
}
