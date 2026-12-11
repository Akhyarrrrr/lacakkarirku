import { NextResponse } from 'next/server';
import { and, desc, eq } from 'drizzle-orm';
import { addEvent, readEvents } from '@/lib/application-events';
import { getAppliedAtForStatus, isApplicationStatus } from '@/lib/application-status';
import { auth } from '@/lib/auth-session';
import { db } from '@/lib/db';
import { isDemoUser } from '@/lib/demo';
import { readJsonObject, readOptionalDate, readString } from '@/lib/request';
import { applications, cvData, jobs } from '@/lib/schema';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Save a job, record that you applied (with which CV), or send it to career-ops. */
export async function POST(request: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Sign in first' }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = await readJsonObject(request);
  } catch {
    return NextResponse.json({ error: 'Send a JSON body' }, { status: 400 });
  }
  const jobId = readString(body, 'jobId');
  const status = readString(body, 'status') || 'Saved';
  if (!UUID.test(jobId)) return NextResponse.json({ error: 'Choose a job' }, { status: 400 });
  if (!isApplicationStatus(status)) return NextResponse.json({ error: 'Unknown status' }, { status: 400 });

  const [job] = await db.select({ id: jobs.id, isDemo: jobs.isDemo }).from(jobs).where(eq(jobs.id, jobId));
  if (!job || job.isDemo !== (await isDemoUser(userId))) return NextResponse.json({ error: 'Job not found' }, { status: 404 });

  const requestedCv = readString(body, 'cvId');
  const [cv] = await db
    .select({ id: cvData.id, name: cvData.name })
    .from(cvData)
    .where(requestedCv && UUID.test(requestedCv) ? and(eq(cvData.id, requestedCv), eq(cvData.userId, userId)) : eq(cvData.userId, userId))
    .orderBy(desc(cvData.isDefault), desc(cvData.updatedAt))
    .limit(1);
  if (requestedCv && !cv) return NextResponse.json({ error: 'That CV is not yours' }, { status: 400 });

  const [existing] = await db
    .select()
    .from(applications)
    .where(and(eq(applications.userId, userId), eq(applications.jobId, jobId)));
  let followUpAt = existing?.followUpAt ?? null;
  try {
    if (Object.hasOwn(body, 'followUpAt')) followUpAt = readOptionalDate(body, 'followUpAt');
  } catch {
    return NextResponse.json({ error: 'Follow-up date is not a date' }, { status: 400 });
  }
  const now = new Date();
  let events = readEvents(existing?.events);
  // Saving never downgrades an application that is already further along.
  const nextStatus = existing && status === 'Saved' ? existing.status : status;
  if (!existing || existing.status !== nextStatus) {
    const text = nextStatus === 'Applied' && cv ? `Applied with ${cv.name}` : nextStatus;
    events = addEvent(events, { at: now.toISOString(), kind: 'status', text });
  }
  const careerOps = body.careerOps === true && !existing?.deepEvalRequestedAt;
  if (careerOps) events = addEvent(events, { at: now.toISOString(), kind: 'note', text: 'Sent to career-ops for a deep evaluation' });

  const values = {
    status: nextStatus,
    cvId: nextStatus === 'Saved' ? (existing?.cvId ?? null) : (cv?.id ?? existing?.cvId ?? null),
    appliedAt: getAppliedAtForStatus(nextStatus as never, existing?.appliedAt),
    followUpAt,
    lastStatusChangedAt: existing?.status === nextStatus ? existing.lastStatusChangedAt : now,
    deepEvalRequestedAt: careerOps ? now : (existing?.deepEvalRequestedAt ?? null),
    events,
    updatedAt: now,
  };
  const [application] = await db
    .insert(applications)
    .values({ userId, jobId, ...values, createdAt: now })
    .onConflictDoUpdate({ target: [applications.userId, applications.jobId], set: values })
    .returning({ id: applications.id, status: applications.status });
  return NextResponse.json({ success: true, application });
}
