import { and, eq, gte, isNull, notExists, or, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { isDemoUser } from '@/lib/demo';
import { applications, dismissals, jobs, matches } from '@/lib/schema';
import type { Flag } from './fit/flags';
import type { RemoteScope, WorkMode } from './jobs/types';
import { sortInbox, type InboxJob } from './inbox-sort';

export { sortInbox, type InboxJob } from './inbox-sort';

const FRESH_DAYS = 14;

const asStrings = (value: unknown) => (Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : []);

/** Active, fresh jobs the user has not skipped or saved yet, best fit first. */
export async function getInbox(userId: string, opts: { limit?: number } = {}): Promise<InboxJob[]> {
  const freshSince = new Date(Date.now() - FRESH_DAYS * 86_400_000);
  const rows = await db
    .select({
      id: jobs.id,
      title: jobs.title,
      company: jobs.company,
      location: jobs.location,
      workMode: jobs.workMode,
      remoteScope: jobs.remoteScope,
      sources: jobs.sources,
      source: jobs.source,
      postedAt: jobs.postedAt,
      createdAt: jobs.createdAt,
      link: jobs.link,
      excerpt: sql<string>`left(coalesce(${jobs.description}, ''), 420)`,
      fit: matches.fit,
      reasons: matches.reasons,
      flags: matches.flags,
      method: matches.method,
    })
    .from(jobs)
    .leftJoin(matches, and(eq(matches.jobId, jobs.id), eq(matches.userId, userId)))
    .where(
      and(
        eq(jobs.isActive, true),
        eq(jobs.isDemo, await isDemoUser(userId)),
        sql`${jobs.liveStatus} <> 'closed'`,
        or(gte(jobs.postedAt, freshSince), and(isNull(jobs.postedAt), gte(jobs.createdAt, freshSince))),
        notExists(db.select().from(dismissals).where(and(eq(dismissals.userId, userId), eq(dismissals.jobId, jobs.id)))),
        notExists(db.select().from(applications).where(and(eq(applications.userId, userId), eq(applications.jobId, jobs.id)))),
      ),
    )
    .orderBy(sql`${matches.fit} desc nulls last`, sql`${jobs.postedAt} desc nulls last`)
    .limit(opts.limit ?? 60);

  return sortInbox(
    rows.map((r) => ({
      id: r.id,
      title: r.title,
      company: r.company,
      location: r.location ?? '',
      workMode: r.workMode as WorkMode,
      remoteScope: r.remoteScope as RemoteScope,
      sources: r.sources.length ? r.sources : [r.source],
      postedAt: r.postedAt ?? r.createdAt,
      link: r.link,
      excerpt: r.excerpt.replace(/\s+/g, ' ').trim(),
      fit: r.fit,
      reasons: asStrings(r.reasons),
      flags: asStrings(r.flags) as Flag[],
      method: r.method,
    })),
  );
}
