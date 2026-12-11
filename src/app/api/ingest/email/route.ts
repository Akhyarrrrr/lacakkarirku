import { NextResponse } from 'next/server';
import { timingSafeEqual } from 'node:crypto';
import { extractJobsFromEmail, sourceFromSender } from '@/lib/email-jobs';
import { ingestJobs } from '@/lib/jobs/ingest';

export const dynamic = 'force-dynamic';
export const maxDuration = 120;

const MAX_BYTES = 512 * 1024;
const MAX_MESSAGES = 20;

function authorized(request: Request) {
  const secret = process.env.INGEST_SECRET;
  const given = request.headers.get('authorization') ?? '';
  if (!secret) return false;
  const want = Buffer.from(`Bearer ${secret}`);
  const got = Buffer.from(given);
  return got.length === want.length && timingSafeEqual(got, want);
}

type Message = { id: string; from: string; subject: string; html: string };
const isMessage = (m: unknown): m is Message =>
  typeof m === 'object' && m !== null && ['id', 'from', 'subject', 'html'].every((k) => typeof (m as Record<string, unknown>)[k] === 'string');

/** Job-alert emails forwarded by the Gmail Apps Script (scripts/gmail-alerts.gs). */
export async function POST(request: Request) {
  if (!process.env.INGEST_SECRET) return NextResponse.json({ error: 'Email ingest is not configured' }, { status: 503 });
  if (!authorized(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const declared = Number(request.headers.get('content-length') ?? 0);
  if (declared > MAX_BYTES) return NextResponse.json({ error: 'Send at most 512 KB per request' }, { status: 413 });
  const raw = await request.text();
  if (Buffer.byteLength(raw) > MAX_BYTES) return NextResponse.json({ error: 'Send at most 512 KB per request' }, { status: 413 });

  let body: { messages?: unknown };
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: 'Send JSON: { messages: [{ id, from, subject, html }] }' }, { status: 400 });
  }
  const messages = Array.isArray(body.messages) ? body.messages : null;
  if (!messages || !messages.length || messages.length > MAX_MESSAGES || !messages.every(isMessage)) {
    return NextResponse.json({ error: `Send JSON: { messages: [{ id, from, subject, html }] } with 1 to ${MAX_MESSAGES} messages` }, { status: 400 });
  }

  const results = [];
  for (const message of messages) {
    const source = sourceFromSender(message.from);
    try {
      const jobs = await extractJobsFromEmail(message);
      const counts = jobs.length ? await ingestJobs(source, 'email', jobs) : { found: 0, inserted: 0, updated: 0 };
      results.push({ id: message.id, source, ...counts });
    } catch (e) {
      // One bad email must not lose the others; the script retries it next hour because it stays unlabelled.
      results.push({ id: message.id, source, error: e instanceof Error ? e.message : 'failed' });
    }
  }
  return NextResponse.json({ ok: true, results });
}
