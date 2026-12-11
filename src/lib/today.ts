import { and, asc, desc, eq, inArray, isNotNull, lte } from 'drizzle-orm';
import { db } from '@/lib/db';
import { applications, jobs, sourceRuns } from '@/lib/schema';

export const ACTIVE_STATUSES = ['Applied', 'Assessment', 'Interview', 'Offer'];

export type FollowUp = { id: string; title: string; company: string; status: string; followUpAt: Date };

/** Applications whose follow-up date is today or already past. */
export async function dueFollowUps(userId: string, now = new Date()): Promise<FollowUp[]> {
  const endOfToday = new Date(now);
  endOfToday.setHours(23, 59, 59, 999);
  const rows = await db
    .select({ id: applications.id, title: jobs.title, company: jobs.company, status: applications.status, followUpAt: applications.followUpAt })
    .from(applications)
    .innerJoin(jobs, eq(jobs.id, applications.jobId))
    .where(
      and(
        eq(applications.userId, userId),
        inArray(applications.status, ACTIVE_STATUSES),
        isNotNull(applications.followUpAt),
        lte(applications.followUpAt, endOfToday),
      ),
    )
    .orderBy(asc(applications.followUpAt))
    .limit(5);
  return rows.map((r) => ({ ...r, followUpAt: r.followUpAt as Date }));
}

export async function lastCollection(): Promise<Date | null> {
  const [row] = await db
    .select({ at: sourceRuns.finishedAt })
    .from(sourceRuns)
    .where(isNotNull(sourceRuns.finishedAt))
    .orderBy(desc(sourceRuns.finishedAt))
    .limit(1);
  return row?.at ?? null;
}
