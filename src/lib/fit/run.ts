import { and, desc, eq, gt, or, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { asStringArray } from '@/lib/cv-types';
import { mergeProfiles } from '@/lib/profile-merge';
import { careerProfiles, cvData, jobs, matches } from '@/lib/schema';
import type { SearchProfile } from '@/lib/jobs/types';
import { scoreJob } from './score';

export async function userProfile(userId: string): Promise<{ profile: SearchProfile; skills: string[] }> {
  const [row] = await db
    .select({
      keywords: careerProfiles.keywords,
      locations: careerProfiles.locations,
      excludeKeywords: careerProfiles.excludeKeywords,
      targetLevel: careerProfiles.targetLevel,
      skills: careerProfiles.skills,
    })
    .from(careerProfiles)
    .where(eq(careerProfiles.userId, userId));
  const [cv] = await db
    .select({ skills: cvData.skills })
    .from(cvData)
    .where(eq(cvData.userId, userId))
    .orderBy(desc(cvData.isDefault), desc(cvData.updatedAt))
    .limit(1);
  const cvSkills = asStringArray(cv?.skills);
  const profile = mergeProfiles(row ? [row] : [], cvSkills);
  return { profile, skills: profile.skills };
}

/**
 * Scores active jobs for one user: jobs never scored, plus jobs changed since `since`
 * (pass `new Date(0)` to re-score everything, e.g. after a new CV).
 * Rows written by the AI brief or career-ops keep their fit and reasons; only flags refresh.
 */
export async function scoreJobsForUser(userId: string, since?: Date, opts: { demo?: boolean } = {}): Promise<number> {
  const { profile, skills } = await userProfile(userId);
  const now = new Date();
  const scored = db.select({ jobId: matches.jobId }).from(matches).where(eq(matches.userId, userId));
  const candidates = await db
    .select({
      id: jobs.id,
      title: jobs.title,
      description: jobs.description,
      location: jobs.location,
      postedAt: jobs.postedAt,
      createdAt: jobs.createdAt,
      liveStatus: jobs.liveStatus,
      workMode: jobs.workMode,
      remoteScope: jobs.remoteScope,
    })
    .from(jobs)
    .where(
      and(
        eq(jobs.isActive, true),
        eq(jobs.isDemo, opts.demo ?? false),
        since ? or(sql`${jobs.id} not in (${scored})`, gt(jobs.updatedAt, since)) : sql`${jobs.id} not in (${scored})`,
      ),
    );

  const rows = candidates.map((job) => {
    const fit = scoreJob(
      {
        postedAt: job.postedAt,
        firstSeenAt: job.createdAt ?? now,
        liveStatus: job.liveStatus,
        workMode: job.workMode as never,
        remoteScope: job.remoteScope as never,
        location: job.location ?? '',
        title: job.title,
        description: job.description ?? '',
      },
      skills,
      profile,
      now,
    );
    return { userId, jobId: job.id, fit: fit.fit, reasons: fit.reasons, flags: fit.flags, method: 'rules', updatedAt: now };
  });

  for (let i = 0; i < rows.length; i += 200) {
    await db
      .insert(matches)
      .values(rows.slice(i, i + 200))
      .onConflictDoUpdate({
        target: [matches.userId, matches.jobId],
        set: {
          fit: sql`case when ${matches.method} in ('ai', 'career-ops') then ${matches.fit} else excluded.fit end`,
          reasons: sql`case when ${matches.method} in ('ai', 'career-ops') then ${matches.reasons} else excluded.reasons end`,
          method: sql`case when ${matches.method} in ('ai', 'career-ops') then ${matches.method} else excluded.method end`,
          flags: sql`excluded.flags`,
          updatedAt: now,
        },
      });
  }
  return rows.length;
}
