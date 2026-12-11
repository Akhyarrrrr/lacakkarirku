import type { SearchProfile } from '../jobs/types';
import { jobFlags, type Flag, type FlagInput } from './flags';
import { canonicalSkills, extractSkills } from './skills';

export type Fit = { fit: 1 | 2 | 3 | 4 | 5; matched: string[]; missing: string[]; flags: Flag[]; reasons: string[] };

export function scoreJob(job: FlagInput, candidateSkills: string[], profile: SearchProfile, now: Date): Fit {
  const required = extractSkills(`${job.title}\n${job.description}`);
  const have = canonicalSkills(candidateSkills);
  const matched = required.filter((s) => have.has(s));
  const missing = required.filter((s) => !have.has(s));
  const flags = jobFlags(job, profile, now);

  const comparable = required.length >= 2 && have.size > 0;
  let fit = comparable ? 1 + Math.round((4 * matched.length) / required.length) : 3;
  if (flags.includes('too-senior') || flags.includes('remote-restricted')) fit = Math.max(1, fit - 1);

  const parts = [matched.length && `Matches ${matched.join(', ')}`, missing.length && `Missing ${missing.join(', ')}`].filter(Boolean);
  const reasons = !have.size
    ? ['Add a CV or your skills to compare this job']
    : comparable
      ? [parts.join(' · ')]
      : ['Not enough detail in the posting to compare skills'];
  return { fit: fit as Fit['fit'], matched, missing, flags, reasons };
}
