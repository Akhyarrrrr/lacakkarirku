import { and, eq, inArray, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { jobs, sourceRuns } from '@/lib/schema';
import { mergeJob } from './merge';
import { normalizeJob } from './normalize';
import type { NormalizedJob, RawJob, Runner } from './types';

export type IngestResult = { found: number; inserted: number; updated: number };

export async function ingestJobs(source: string, runner: Runner, raws: RawJob[]): Promise<IngestResult> {
  const unique = new Map<string, NormalizedJob>();
  for (const raw of raws) {
    const job = normalizeJob({ ...raw, source });
    if (job && !unique.has(job.fingerprint)) unique.set(job.fingerprint, job);
  }
  const incoming = [...unique.values()];
  if (!incoming.length) return { found: raws.length, inserted: 0, updated: 0 };

  const existingRows = await db
    .select({
      id: jobs.id,
      fingerprint: jobs.fingerprint,
      sources: jobs.sources,
      postedAt: jobs.postedAt,
      description: jobs.description,
      remoteScope: jobs.remoteScope,
      workMode: jobs.workMode,
    })
    .from(jobs)
    .where(and(inArray(jobs.fingerprint, incoming.map((j) => j.fingerprint)), eq(jobs.isDemo, false)));
  const byFingerprint = new Map(existingRows.map((row) => [row.fingerprint, row]));

  const now = new Date();
  const inserts: (typeof jobs.$inferInsert)[] = [];
  const updates = [];
  for (const job of incoming) {
    const existing = byFingerprint.get(job.fingerprint) ?? null;
    const merged = mergeJob(existing, job);
    if (!existing) {
      inserts.push({
        title: job.title,
        company: job.company,
        link: job.link,
        source,
        location: job.location,
        description: merged.description,
        postedAt: merged.postedAt,
        salaryMin: job.salaryMin,
        salaryMax: job.salaryMax,
        currency: job.currency,
        externalId: job.externalId,
        fingerprint: job.fingerprint,
        sources: merged.sources,
        remoteScope: job.remoteScope,
        workMode: job.workMode,
        jobType: job.workMode === 'unknown' ? null : job.workMode,
        lastSeenAt: now,
        scrapedAt: now,
        isActive: true,
        sourceReliability: runner === 'server' ? 'feed' : runner,
      });
      continue;
    }
    updates.push(
      db
        .update(jobs)
        .set({
          sources: merged.sources,
          postedAt: merged.postedAt,
          description: merged.description,
          remoteScope: existing.remoteScope === 'unknown' ? job.remoteScope : existing.remoteScope,
          workMode: existing.workMode === 'unknown' ? job.workMode : existing.workMode,
          lastSeenAt: now,
          isActive: true,
          updatedAt: now,
        })
        .where(eq(jobs.id, existing.id)),
    );
  }

  for (let i = 0; i < inserts.length; i += 100) {
    await db
      .insert(jobs)
      .values(inserts.slice(i, i + 100))
      .onConflictDoUpdate({
        target: [jobs.link, jobs.source],
        set: { lastSeenAt: now, isActive: true, fingerprint: sql`excluded.fingerprint`, updatedAt: now },
      });
  }
  for (let i = 0; i < updates.length; i += 50) {
    const chunk = updates.slice(i, i + 50);
    if (chunk.length) await db.batch(chunk as [(typeof chunk)[number], ...(typeof chunk)[number][]]);
  }
  return { found: raws.length, inserted: inserts.length, updated: updates.length };
}

export async function recordRun(source: string, runner: Runner, fn: () => Promise<IngestResult>): Promise<void> {
  const startedAt = new Date();
  let result: IngestResult = { found: 0, inserted: 0, updated: 0 };
  let error: string | null = null;
  try {
    result = await fn();
    if (result.found === 0) error = 'No jobs returned';
  } catch (e) {
    error = (e instanceof Error ? e.message : String(e)).slice(0, 500);
  }
  try {
    await db.insert(sourceRuns).values({ source, runner, startedAt, finishedAt: new Date(), ...result, error });
  } catch (e) {
    console.error(`[source-run] could not record ${source}:`, e);
  }
}
