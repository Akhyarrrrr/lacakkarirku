import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { auth } from '@/lib/auth-session';
import { db } from '@/lib/db';
import { isDemoUser } from '@/lib/demo';
import { scoreJobsForUser } from '@/lib/fit/run';
import { readJsonObject, readString, readStringArray } from '@/lib/request';
import { careerProfiles } from '@/lib/schema';

const LEVELS = new Set(['junior', 'mid', 'senior']);
const list = (body: Record<string, unknown>, key: string) =>
  [...new Set(readStringArray(body, key).map((s) => s.slice(0, 60)))].slice(0, 30);

export async function GET() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Sign in first' }, { status: 401 });
  const [profile] = await db.select().from(careerProfiles).where(eq(careerProfiles.userId, userId));
  return NextResponse.json({ profile: profile ?? null });
}

/** Saves what to look for, then rescores this user's jobs so Today reflects it at once. */
export async function PUT(request: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Sign in first' }, { status: 401 });
  if (await isDemoUser(userId)) return NextResponse.json({ error: 'The demo profile cannot be changed' }, { status: 403 });

  let body: Record<string, unknown>;
  try {
    body = await readJsonObject(request);
  } catch {
    return NextResponse.json({ error: 'Send a JSON body' }, { status: 400 });
  }
  const level = readString(body, 'targetLevel');
  if (level && !LEVELS.has(level)) return NextResponse.json({ error: 'Level is junior, mid or senior' }, { status: 400 });

  const values = {
    keywords: list(body, 'keywords'),
    skills: list(body, 'skills'),
    locations: list(body, 'locations'),
    excludeKeywords: list(body, 'excludeKeywords'),
    targetLevel: level || null,
    updatedAt: new Date(),
  };
  await db
    .insert(careerProfiles)
    .values({ userId, ...values })
    .onConflictDoUpdate({ target: careerProfiles.userId, set: values });
  const rescored = await scoreJobsForUser(userId, new Date(0));
  return NextResponse.json({ success: true, rescored });
}
