import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { auth } from '@/lib/auth-session';
import { db } from '@/lib/db';
import { isDemoUser } from '@/lib/demo';
import { applications, dismissals, jobs } from '@/lib/schema';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DECISIONS = new Set(['skip', 'save', 'undo']);

export async function POST(request: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Sign in first' }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { jobId?: unknown; decision?: unknown } | null;
  const jobId = typeof body?.jobId === 'string' ? body.jobId : '';
  const decision = typeof body?.decision === 'string' ? body.decision : '';
  if (!UUID.test(jobId) || !DECISIONS.has(decision)) {
    return NextResponse.json({ error: 'Send { jobId, decision: "skip" | "save" | "undo" }' }, { status: 400 });
  }
  const [job] = await db.select({ id: jobs.id, isDemo: jobs.isDemo }).from(jobs).where(eq(jobs.id, jobId));
  // The demo account only sees demo jobs and everyone else only real ones.
  if (!job || job.isDemo !== (await isDemoUser(userId))) return NextResponse.json({ error: 'Job not found' }, { status: 404 });

  if (decision === 'skip') {
    await db.insert(dismissals).values({ userId, jobId }).onConflictDoNothing();
  } else if (decision === 'save') {
    await db
      .insert(applications)
      .values({ userId, jobId, status: 'Saved', events: [{ at: new Date().toISOString(), kind: 'status', text: 'Saved' }] })
      .onConflictDoNothing();
  } else {
    await db.batch([
      db.delete(dismissals).where(and(eq(dismissals.userId, userId), eq(dismissals.jobId, jobId))),
      db.delete(applications).where(and(eq(applications.userId, userId), eq(applications.jobId, jobId), eq(applications.status, 'Saved'))),
    ]);
  }
  return NextResponse.json({ ok: true, decision });
}
