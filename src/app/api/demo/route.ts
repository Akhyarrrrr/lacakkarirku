import { NextResponse } from 'next/server';
import { getSessionCookie } from 'better-auth/cookies';
import { betterAuthInstance } from '@/lib/auth';
import { sameOriginPost } from '@/lib/demo-guard';

/** "Try the demo": signs the visitor into the shared demo account and opens the app. */
export async function POST(request: Request) {
  const email = process.env.DEMO_EMAIL;
  const password = process.env.DEMO_PASSWORD;
  if (!email || !password) return NextResponse.json({ error: 'The demo is not set up' }, { status: 503 });
  const appUrl = process.env.BETTER_AUTH_URL || new URL(request.url).origin;
  if (!sameOriginPost(request.headers, appUrl)) return NextResponse.json({ error: 'Open the demo from the LacakKarirku page' }, { status: 403 });
  // Someone already signed in keeps their own session.
  if (getSessionCookie(request)) return NextResponse.redirect(new URL('/dashboard', request.url), 303);
  const signedIn = await betterAuthInstance.api.signInEmail({ body: { email, password }, asResponse: true });
  if (!signedIn.ok) return NextResponse.json({ error: 'The demo is resting, try again later' }, { status: 503 });
  const response = NextResponse.redirect(new URL('/dashboard', request.url), 303);
  for (const cookie of signedIn.headers.getSetCookie()) response.headers.append('set-cookie', cookie);
  return response;
}
