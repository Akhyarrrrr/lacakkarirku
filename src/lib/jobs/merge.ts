import type { NormalizedJob } from './types';

export type ExistingJob = { sources: string[]; postedAt: Date | null; description: string | null };

export function mergeJob(existing: ExistingJob | null, incoming: NormalizedJob) {
  if (!existing) {
    return { action: 'insert' as const, sources: [incoming.source], postedAt: incoming.postedAt, description: incoming.description };
  }
  const sources = existing.sources.includes(incoming.source) ? existing.sources : [...existing.sources, incoming.source];
  const dates = [existing.postedAt, incoming.postedAt].filter((d): d is Date => d instanceof Date);
  const postedAt = dates.length ? new Date(Math.min(...dates.map((d) => d.getTime()))) : null;
  const description =
    (existing.description || '').length >= incoming.description.length ? existing.description || '' : incoming.description;
  return { action: 'update' as const, sources, postedAt, description };
}
