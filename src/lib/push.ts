import webpush from 'web-push';
import { and, eq, gte, inArray, isNotNull, lt, notExists, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { applications, dismissals, jobs, matches, pushLog, pushSubscriptions } from '@/lib/schema';
import { digestText, pickInstantAlerts } from './push-text';

export { digestText, isPushEndpoint, pickInstantAlerts } from './push-text';

export type PushPayload = { title: string; body: string; url: string; tag: string };

function configured() {
  const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT } = process.env;
  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY || !VAPID_SUBJECT) return false;
  webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
  return true;
}

/** Sends to every device the user enabled; forgets devices the push service says are gone. Returns devices reached. */
export async function sendPush(userId: string, payload: PushPayload, kind = payload.tag): Promise<number> {
  if (!configured()) return 0;
  const subs = await db.select().from(pushSubscriptions).where(eq(pushSubscriptions.userId, userId));
  let reached = 0;
  for (const sub of subs) {
    try {
      await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, JSON.stringify(payload), {
        TTL: 12 * 3600,
        urgency: 'normal',
        timeout: 10_000,
      });
      reached++;
    } catch (e) {
      const status = (e as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) await db.delete(pushSubscriptions).where(eq(pushSubscriptions.id, sub.id));
      else console.error('[push]', status ?? '', e instanceof Error ? e.message : e);
    }
  }
  if (reached) await db.insert(pushLog).values({ userId, kind });
  return reached;
}

export async function sentToday(userId: string, kind: string) {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(pushLog)
    .where(and(eq(pushLog.userId, userId), eq(pushLog.kind, kind), gte(pushLog.sentAt, new Date(Date.now() - 86_400_000))));
  return row?.n ?? 0;
}

/** Morning digest: jobs first seen since `since` that are still in the user's inbox. */
export async function sendDigest(userId: string, since: Date) {
  const [counts] = await db
    .select({
      total: sql<number>`count(*)::int`,
      high: sql<number>`count(*) filter (where ${matches.fit} >= 4)::int`,
    })
    .from(matches)
    .innerJoin(jobs, eq(jobs.id, matches.jobId))
    .where(
      and(
        eq(matches.userId, userId),
        eq(jobs.isActive, true),
        gte(jobs.createdAt, since),
        notExists(db.select().from(dismissals).where(and(eq(dismissals.userId, userId), eq(dismissals.jobId, jobs.id)))),
      ),
    );
  const body = digestText(counts?.total ?? 0, counts?.high ?? 0);
  if (!body) return 0;
  return sendPush(userId, { title: 'Today in LacakKarirku', body, url: '/dashboard', tag: 'digest' });
}

const FOLLOW_UP_STATUSES = ['Applied', 'Assessment', 'Interview', 'Offer'];

/** "Follow up with <company> today" for follow-ups in this run's 24-hour window (each one is reminded once). */
export async function sendFollowUps(userId: string, now = new Date()) {
  const due = await db
    .select({ id: applications.id, company: jobs.company })
    .from(applications)
    .innerJoin(jobs, eq(jobs.id, applications.jobId))
    .where(
      and(
        eq(applications.userId, userId),
        inArray(applications.status, FOLLOW_UP_STATUSES),
        isNotNull(applications.followUpAt),
        gte(applications.followUpAt, new Date(now.getTime() - 6 * 3_600_000)),
        lt(applications.followUpAt, new Date(now.getTime() + 18 * 3_600_000)),
      ),
    );
  let sent = 0;
  for (const app of due) {
    sent += await sendPush(userId, { title: 'Follow up today', body: `Follow up with ${app.company} today`, url: `/dashboard/applications/${app.id}`, tag: `follow-up-${app.id}` }, 'follow-up');
  }
  return sent;
}

/** Instant alerts for strong new fits (fit 4+), at most three a day. */
export async function sendInstantAlerts(userId: string, since: Date) {
  const fresh = await db
    .select({ id: jobs.id, fit: matches.fit, title: jobs.title, company: jobs.company })
    .from(matches)
    .innerJoin(jobs, eq(jobs.id, matches.jobId))
    .where(and(eq(matches.userId, userId), eq(jobs.isActive, true), gte(jobs.createdAt, since), gte(matches.fit, 4)));
  const picked = pickInstantAlerts(fresh.map((j) => ({ id: j.id, fit: j.fit ?? 0 })), await sentToday(userId, 'instant'));
  let sent = 0;
  for (const id of picked) {
    const job = fresh.find((j) => j.id === id)!;
    sent += await sendPush(userId, { title: `Fit ${job.fit}/5 · ${job.company}`, body: job.title, url: `/dashboard/jobs/${id}`, tag: `job-${id}` }, 'instant');
  }
  return sent;
}
