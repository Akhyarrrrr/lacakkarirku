import { and, eq, inArray } from 'drizzle-orm';
import { db } from '@/lib/db';
import { demoEmail } from '@/lib/demo';
import { scoreJobsForUser } from '@/lib/fit/run';
import { normalizeJob } from '@/lib/jobs/normalize';
import { applications, authSessions, authUsers, careerProfiles, dismissals, jobs, matches } from '@/lib/schema';
import { DEMO_KEYWORDS, DEMO_SKILLS, demoApplications, demoJobs } from './fixtures';

export async function demoUserId(): Promise<string | null> {
  const email = demoEmail();
  if (!email) return null;
  const [user] = await db.select({ id: authUsers.id }).from(authUsers).where(eq(authUsers.email, email));
  return user?.id ?? null;
}

/** Puts the demo account back to its starting state: fresh fictional jobs, a few applications, nothing skipped. */
export async function resetDemo(now = new Date()): Promise<boolean> {
  const userId = await demoUserId();
  if (!userId) return false;

  const normalized = demoJobs(now).map((raw) => normalizeJob(raw)!);
  for (const job of normalized) {
    await db
      .insert(jobs)
      .values({
        title: job.title, company: job.company, link: job.link, source: job.source, location: job.location,
        description: job.description, postedAt: job.postedAt, salaryMin: job.salaryMin, salaryMax: job.salaryMax,
        currency: job.currency, fingerprint: job.fingerprint, sources: [job.source], remoteScope: job.remoteScope,
        workMode: job.workMode, lastSeenAt: now, scrapedAt: now, isActive: true, isDemo: true, liveStatus: 'open',
        sourceReliability: 'demo',
      })
      .onConflictDoUpdate({
        target: [jobs.link, jobs.source],
        set: { postedAt: job.postedAt, lastSeenAt: now, isActive: true, isDemo: true, liveStatus: 'open', updatedAt: now },
      });
  }
  const rows = await db.select({ id: jobs.id, link: jobs.link }).from(jobs).where(and(eq(jobs.isDemo, true), inArray(jobs.link, normalized.map((j) => j.link))));
  const idByLink = new Map(rows.map((r) => [r.link, r.id]));

  await db.batch([
    db.delete(applications).where(eq(applications.userId, userId)),
    db.delete(dismissals).where(eq(dismissals.userId, userId)),
    db.delete(matches).where(eq(matches.userId, userId)),
    // Visitors start fresh each day; yesterday's demo sessions end.
    db.delete(authSessions).where(eq(authSessions.userId, userId)),
    db
      .insert(careerProfiles)
      .values({ userId, keywords: DEMO_KEYWORDS, locations: ['Indonesia', 'Remote'], skills: DEMO_SKILLS, targetLevel: 'junior' })
      .onConflictDoUpdate({ target: careerProfiles.userId, set: { keywords: DEMO_KEYWORDS, locations: ['Indonesia', 'Remote'], skills: DEMO_SKILLS, targetLevel: 'junior', updatedAt: now } }),
  ]);
  const day = 86_400_000;
  for (const app of demoApplications) {
    const jobId = idByLink.get(app.link);
    if (!jobId) continue;
    const at = new Date(now.getTime() - app.daysAgo * day);
    await db.insert(applications).values({
      userId, jobId, status: app.status, notes: app.notes ?? null,
      appliedAt: app.status === 'Saved' ? null : at,
      followUpAt: app.followUpInDays == null ? null : new Date(now.getTime() + app.followUpInDays * day),
      lastStatusChangedAt: at, createdAt: at, updatedAt: at,
      events: [{ at: at.toISOString(), kind: 'status' as const, text: app.status }],
    });
  }
  await scoreJobsForUser(userId, new Date(0), { demo: true });
  return true;
}
