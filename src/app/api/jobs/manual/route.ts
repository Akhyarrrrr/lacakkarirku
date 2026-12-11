import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { auth } from '@/lib/auth-session';
import { db } from '@/lib/db';
import { isDemoUser } from '@/lib/demo';
import { scoreJobsForUser } from '@/lib/fit/run';
import { ingestJobs } from '@/lib/jobs/ingest';
import { normalizeJob } from '@/lib/jobs/normalize';
import type { RawJob } from '@/lib/jobs/types';
import { isSafeUrl } from '@/lib/safe-url';
import { applications, jobs, matches } from '@/lib/schema';
import { inferJobSource } from '@/lib/source';
import { and, or } from 'drizzle-orm';

const text = (body: Record<string, unknown>, key: string, max = 20_000) =>
  typeof body[key] === 'string' ? (body[key] as string).trim().slice(0, max) : '';

/** Saves a job the user added by hand or from a shared link, and puts it in their applications as Saved. */
export async function POST(request: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Sign in first' }, { status: 401 });
  if (await isDemoUser(userId)) return NextResponse.json({ error: 'Adding jobs is off in the demo' }, { status: 403 });

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== 'object' || Array.isArray(body)) return NextResponse.json({ error: 'Send the job as JSON' }, { status: 400 });

  const link = text(body, 'link', 2000);
  if (!isSafeUrl(link)) return NextResponse.json({ error: 'The job link must be a public http(s) address' }, { status: 400 });
  const title = text(body, 'title', 300);
  if (!title) return NextResponse.json({ error: 'Add the job title' }, { status: 400 });

  const source = inferJobSource(link);
  const description = [text(body, 'description'), text(body, 'requirements')].filter(Boolean).join('\n\n');
  const raw: RawJob = {
    source,
    title,
    company: text(body, 'company', 300) || 'Unknown company',
    link,
    location: text(body, 'location', 300) || undefined,
    description: description || undefined,
    jobType: text(body, 'jobType', 60) || undefined,
    postedAt: text(body, 'postedAt', 40) || null,
  };
  const normalized = normalizeJob(raw);
  if (!normalized) return NextResponse.json({ error: 'This job is missing a title, company or link' }, { status: 400 });

  // A job someone else's collector already found is used as it is: one user's typing never rewrites a shared row.
  const findJob = () =>
    db
      .select({ id: jobs.id })
      .from(jobs)
      .where(and(eq(jobs.isDemo, false), or(eq(jobs.fingerprint, normalized.fingerprint), eq(jobs.link, normalized.link))));
  let [job] = await findJob();
  if (!job) {
    await ingestJobs(source, 'manual', [raw]);
    [job] = await findJob();
  }
  if (!job) return NextResponse.json({ error: 'The job could not be saved, try again' }, { status: 500 });

  await db
    .insert(applications)
    .values({ userId, jobId: job.id, status: 'Saved', events: [{ at: new Date().toISOString(), kind: 'status', text: 'Saved from a link' }] })
    .onConflictDoNothing();
  await scoreJobsForUser(userId, new Date(Date.now() - 60_000));
  const [match] = await db.select({ fit: matches.fit }).from(matches).where(and(eq(matches.userId, userId), eq(matches.jobId, job.id)));
  return NextResponse.json({ success: true, jobId: job.id, source, fit: match?.fit ?? null });
}
