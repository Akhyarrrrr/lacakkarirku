import { NextResponse } from 'next/server';
import { getSessionCookie } from 'better-auth/cookies';
import { betterAuthInstance } from '@/lib/auth';
import { sameOriginPost } from '@/lib/demo-guard';

/** "Try the demo": signs the visitor into the shared demo account and opens the app. */
export async function POST(request: Request) {
  const email = process.env.DEMO_EMAIL;
  const password = process.env.DEMO_PASSWORD;
  // A visitor pressed a button: send them somewhere readable, not to a JSON error.
  const resting = () => NextResponse.redirect(new URL('/sign-in?demo=off', request.url), 303);
  if (!email || !password) return resting();
  const appUrl = process.env.BETTER_AUTH_URL || new URL(request.url).origin;
  if (!sameOriginPost(request.headers, appUrl)) return NextResponse.json({ error: 'Open the demo from the LacakKarirku page' }, { status: 403 });
  // Someone already signed in keeps their own session.
  if (getSessionCookie(request)) return NextResponse.redirect(new URL('/dashboard', request.url), 303);
  const signedIn = await betterAuthInstance.api.signInEmail({ body: { email, password }, asResponse: true });
  if (!signedIn.ok) return resting();
  const response = NextResponse.redirect(new URL('/dashboard', request.url), 303);
  for (const cookie of signedIn.headers.getSetCookie()) response.headers.append('set-cookie', cookie);
  return response;
}
