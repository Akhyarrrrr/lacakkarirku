import { and, desc, eq, gte, ilike, inArray, or, sql, type SQL } from 'drizzle-orm';
import { db } from '@/lib/db';
import { isDemoUser } from '@/lib/demo';
import { applications, dismissals, jobs, matches } from '@/lib/schema';

export type SearchFilters = { q: string; work: string; loc: string; src: string; age: string; fit: string };

export const WORK_OPTIONS = [
  ['', 'Any way of working'],
  ['remote-id', 'Remote from Indonesia'],
  ['remote-world', 'Remote, worldwide'],
  ['office', 'On-site or hybrid'],
] as const;
export const AGE_OPTIONS = [['', 'Any time'], ['3', 'Last 3 days'], ['7', 'Last 7 days'], ['14', 'Last 14 days']] as const;
export const FIT_OPTIONS = [['', 'Any fit'], ['3', 'Fit 3 or more'], ['4', 'Fit 4 or more'], ['5', 'Fit 5 only']] as const;

const like = (s: string) => `%${s.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

export function readFilters(params: Record<string, string | string[] | undefined>): SearchFilters {
  const one = (k: string) => (typeof params[k] === 'string' ? (params[k] as string).trim().slice(0, 100) : '');
  return { q: one('q'), work: one('work'), loc: one('loc'), src: one('src'), age: one('age'), fit: one('fit') };
}

export async function searchJobs(userId: string, f: SearchFilters) {
  const demo = await isDemoUser(userId);
  const where: (SQL | undefined)[] = [eq(jobs.isActive, true), eq(jobs.isDemo, demo), sql`${jobs.liveStatus} <> 'closed'`];
  if (f.q) where.push(or(ilike(jobs.title, like(f.q)), ilike(jobs.company, like(f.q)), ilike(jobs.description, like(f.q))));
  if (f.work === 'remote-id') where.push(eq(jobs.workMode, 'remote'), inArray(jobs.remoteScope, ['indonesia', 'worldwide']));
  if (f.work === 'remote-world') where.push(eq(jobs.workMode, 'remote'), eq(jobs.remoteScope, 'worldwide'));
  if (f.work === 'office') where.push(inArray(jobs.workMode, ['onsite', 'hybrid']));
  if (f.loc) where.push(ilike(jobs.location, like(f.loc)));
  if (f.src) where.push(sql`${f.src} = any(${jobs.sources})`);
  const days = Number(f.age);
  if (days > 0) where.push(gte(sql`coalesce(${jobs.postedAt}, ${jobs.createdAt})`, new Date(Date.now() - days * 86_400_000).toISOString()));
  const minFit = Number(f.fit);
  if (minFit > 0) where.push(gte(matches.fit, minFit));

  return db
    .select({
      id: jobs.id,
      title: jobs.title,
      company: jobs.company,
      location: jobs.location,
      workMode: jobs.workMode,
      sources: jobs.sources,
      postedAt: sql<Date>`coalesce(${jobs.postedAt}, ${jobs.createdAt})`.mapWith(jobs.postedAt),
      fit: matches.fit,
      status: applications.status,
      skipped: sql<boolean>`${dismissals.jobId} is not null`,
    })
    .from(jobs)
    .leftJoin(matches, and(eq(matches.jobId, jobs.id), eq(matches.userId, userId)))
    .leftJoin(applications, and(eq(applications.jobId, jobs.id), eq(applications.userId, userId)))
    .leftJoin(dismissals, and(eq(dismissals.jobId, jobs.id), eq(dismissals.userId, userId)))
    .where(and(...where))
    .orderBy(sql`${matches.fit} desc nulls last`, desc(sql`coalesce(${jobs.postedAt}, ${jobs.createdAt})`))
    .limit(60);
}

export async function jobSources(userId: string): Promise<string[]> {
  const rows = await db.execute(
    sql`select distinct unnest(sources) as s from jobs where is_active and is_demo = ${await isDemoUser(userId)} order by 1`,
  );
  return (rows.rows as { s: string }[]).map((r) => r.s);
}
