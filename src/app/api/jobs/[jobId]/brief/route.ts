import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { auth } from '@/lib/auth-session';
import { db } from '@/lib/db';
import { aiBrief, briefsToday, candidateText, saveBrief } from '@/lib/fit/brief';
import { scoreJobsForUser } from '@/lib/fit/run';
import { jobs, matches } from '@/lib/schema';
import { isDemoUser } from '@/lib/demo';

const ON_DEMAND_LIMIT = 50;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(_request: Request, { params }: { params: Promise<{ jobId: string }> }) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Sign in first' }, { status: 401 });
  if (await isDemoUser(userId)) {
    return NextResponse.json({ error: 'AI briefs are off in the demo' }, { status: 403 });
  }
  const { jobId } = await params;
  const [job] = UUID.test(jobId)
    ? await db
        .select({ title: jobs.title, company: jobs.company, location: jobs.location, description: jobs.description })
        .from(jobs)
        .where(and(eq(jobs.id, jobId), eq(jobs.isDemo, false)))
    : [];
  if (!job) return NextResponse.json({ error: 'Job not found' }, { status: 404 });

  // Asking again for the same job returns the brief already saved; only new jobs reach the model and the daily limit.
  const [saved] = await db
    .select({ summary: matches.summary, fit: matches.fit, reasons: matches.reasons, flags: matches.flags })
    .from(matches)
    .where(and(eq(matches.userId, userId), eq(matches.jobId, jobId), eq(matches.method, 'ai')));
  if (saved) return NextResponse.json({ ok: true, cached: true, brief: saved });
  if ((await briefsToday(userId)) >= ON_DEMAND_LIMIT) {
    return NextResponse.json({ error: 'Daily brief limit reached, try tomorrow' }, { status: 429 });
  }

  const brief = await aiBrief(job, await candidateText(userId)).catch(() => null);
  if (!brief) return NextResponse.json({ error: 'The AI could not read this job, try again later' }, { status: 502 });
  const [existing] = await db.select({ id: matches.id }).from(matches).where(and(eq(matches.userId, userId), eq(matches.jobId, jobId)));
  if (!existing) await scoreJobsForUser(userId, new Date(Date.now() - 60_000));
  await saveBrief(userId, jobId, brief);
  return NextResponse.json({ ok: true, brief });
}
