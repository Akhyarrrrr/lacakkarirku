import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { addEvent, readEvents } from '@/lib/application-events';
import { getAppliedAtForStatus, isApplicationStatus } from '@/lib/application-status';
import { auth } from '@/lib/auth-session';
import { db } from '@/lib/db';
import { shortDate } from '@/lib/job-display';
import { readJsonObject, readOptionalDate, readString } from '@/lib/request';
import { applications } from '@/lib/schema';

type RouteContext = { params: Promise<{ applicationId: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Sign in first' }, { status: 401 });

  const { applicationId } = await context.params;
  let body: Record<string, unknown>;
  try {
    body = await readJsonObject(request);
  } catch {
    return NextResponse.json({ error: 'Send a JSON body' }, { status: 400 });
  }
  const [existing] = await db
    .select()
    .from(applications)
    .where(and(eq(applications.id, applicationId), eq(applications.userId, userId)))
    .catch(() => []);
  if (!existing) return NextResponse.json({ error: 'Application not found' }, { status: 404 });

  const status = readString(body, 'status') || existing.status;
  if (!isApplicationStatus(status)) return NextResponse.json({ error: 'Unknown status' }, { status: 400 });

  const now = new Date();
  let events = readEvents(existing.events);
  if (status !== existing.status) events = addEvent(events, { at: now.toISOString(), kind: 'status', text: status });

  let followUpAt = existing.followUpAt;
  if (Object.hasOwn(body, 'followUpAt')) {
    try {
      followUpAt = readOptionalDate(body, 'followUpAt');
    } catch {
      return NextResponse.json({ error: 'Follow-up date is not a date' }, { status: 400 });
    }
    if ((followUpAt?.getTime() ?? null) !== (existing.followUpAt?.getTime() ?? null)) {
      events = addEvent(events, { at: now.toISOString(), kind: 'follow-up', text: followUpAt ? `Follow up on ${shortDate(followUpAt)}` : 'Follow-up cleared' });
    }
  }
  const note = readString(body, 'note').slice(0, 2000);
  if (note) events = addEvent(events, { at: now.toISOString(), kind: 'note', text: note });
  const careerOps = body.careerOps === true && !existing.deepEvalRequestedAt;
  if (careerOps) events = addEvent(events, { at: now.toISOString(), kind: 'note', text: 'Sent to career-ops for a deep evaluation' });

  const has = (k: string) => Object.hasOwn(body, k);
  const [application] = await db
    .update(applications)
    .set({
      status,
      notes: has('notes') ? readString(body, 'notes').slice(0, 10_000) || null : existing.notes,
      contactName: has('contactName') ? readString(body, 'contactName').slice(0, 200) || null : existing.contactName,
      contactEmail: has('contactEmail') ? readString(body, 'contactEmail').slice(0, 200) || null : existing.contactEmail,
      followUpAt,
      appliedAt: getAppliedAtForStatus(status, existing.appliedAt),
      lastStatusChangedAt: status === existing.status ? existing.lastStatusChangedAt : now,
      deepEvalRequestedAt: careerOps ? now : existing.deepEvalRequestedAt,
      events,
      updatedAt: now,
    })
    .where(and(eq(applications.id, applicationId), eq(applications.userId, userId)))
    .returning({ id: applications.id, status: applications.status });
  return NextResponse.json({ success: true, application });
}
