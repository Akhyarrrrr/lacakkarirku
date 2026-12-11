import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { auth } from '@/lib/auth-session';
import { db } from '@/lib/db';
import { aiBrief, briefsToday, candidateText, saveBrief } from '@/lib/fit/brief';
import { scoreJobsForUser } from '@/lib/fit/run';
import { authUsers, jobs, matches } from '@/lib/schema';

const ON_DEMAND_LIMIT = 50;

export async function POST(_request: Request, { params }: { params: Promise<{ jobId: string }> }) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Sign in first' }, { status: 401 });
  const [user] = await db.select({ email: authUsers.email }).from(authUsers).where(eq(authUsers.id, userId));
  if (user && user.email.toLowerCase() === (process.env.DEMO_EMAIL || '').toLowerCase()) {
    return NextResponse.json({ error: 'AI briefs are off in the demo' }, { status: 403 });
  }
  if ((await briefsToday(userId)) >= ON_DEMAND_LIMIT) {
    return NextResponse.json({ error: 'Daily brief limit reached, try tomorrow' }, { status: 429 });
  }
  const { jobId } = await params;
  const [job] = await db
    .select({ title: jobs.title, company: jobs.company, location: jobs.location, description: jobs.description })
    .from(jobs)
    .where(eq(jobs.id, jobId));
  if (!job) return NextResponse.json({ error: 'Job not found' }, { status: 404 });

  const brief = await aiBrief(job, await candidateText(userId)).catch(() => null);
  if (!brief) return NextResponse.json({ error: 'The AI could not read this job, try again later' }, { status: 502 });
  const [existing] = await db.select({ id: matches.id }).from(matches).where(and(eq(matches.userId, userId), eq(matches.jobId, jobId)));
  if (!existing) await scoreJobsForUser(userId, new Date(Date.now() - 60_000));
  await saveBrief(userId, jobId, brief);
  return NextResponse.json({ ok: true, brief });
}
