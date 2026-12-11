import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { auth } from '@/lib/auth-session';
import { db } from '@/lib/db';
import { isDemoUser } from '@/lib/demo';
import { isPushEndpoint } from '@/lib/push';
import { pushSubscriptions } from '@/lib/schema';

/** The public VAPID key the browser needs before it can subscribe. */
export async function GET() {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  if (!publicKey) return NextResponse.json({ error: 'Notifications are not configured' }, { status: 503 });
  return NextResponse.json({ publicKey });
}

type Sub = { endpoint: string; keys: { p256dh: string; auth: string } };
const isSub = (v: unknown): v is Sub => {
  const s = v as Sub;
  return typeof s?.endpoint === 'string' && typeof s.keys?.p256dh === 'string' && typeof s.keys?.auth === 'string'
    && s.keys.p256dh.length < 200 && s.keys.auth.length < 100 && s.endpoint.length < 1000;
};

export async function POST(request: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Sign in first' }, { status: 401 });
  if (await isDemoUser(userId)) return NextResponse.json({ error: 'Notifications are off in the demo' }, { status: 403 });
  const sub = await request.json().catch(() => null);
  if (!isSub(sub) || !isPushEndpoint(sub.endpoint)) return NextResponse.json({ error: 'Send the browser push subscription' }, { status: 400 });
  await db
    .insert(pushSubscriptions)
    .values({ userId, endpoint: sub.endpoint, p256dh: sub.keys.p256dh, auth: sub.keys.auth })
    .onConflictDoUpdate({ target: pushSubscriptions.endpoint, set: { userId, p256dh: sub.keys.p256dh, auth: sub.keys.auth } });
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Sign in first' }, { status: 401 });
  const body = (await request.json().catch(() => null)) as { endpoint?: unknown } | null;
  if (typeof body?.endpoint !== 'string') return NextResponse.json({ error: 'Send the endpoint to remove' }, { status: 400 });
  await db.delete(pushSubscriptions).where(and(eq(pushSubscriptions.userId, userId), eq(pushSubscriptions.endpoint, body.endpoint)));
  return NextResponse.json({ ok: true });
}
