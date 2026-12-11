import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth-session';
import { isDemoUser } from '@/lib/demo';
import { parseJobPosting } from '@/lib/jsonld';
import { fetchPublicHtml } from '@/lib/safe-fetch';
import { isSafeUrl } from '@/lib/safe-url';
import { inferJobSource } from '@/lib/source';

/** Reads a job page the user shared (iPhone Shortcut or paste) and returns the fields it could find. */
export async function GET(request: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Sign in first' }, { status: 401 });
  if (await isDemoUser(userId)) return NextResponse.json({ error: 'Adding jobs is off in the demo' }, { status: 403 });

  const url = new URL(request.url).searchParams.get('url')?.trim() ?? '';
  if (!isSafeUrl(url)) return NextResponse.json({ error: 'Paste a public http(s) job link' }, { status: 400 });

  const source = inferJobSource(url);
  try {
    const job = parseJobPosting(await fetchPublicHtml(url), url);
    return NextResponse.json({ found: Boolean(job), job: { link: url, source, ...job } });
  } catch (e) {
    // The page could not be read (login wall, bot check, timeout): the form still opens with the link filled in.
    return NextResponse.json({ found: false, job: { link: url, source }, reason: e instanceof Error ? e.message : 'unreadable' });
  }
}
