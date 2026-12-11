import { getSessionCookie } from 'better-auth/cookies';
import { NextResponse, type NextRequest } from 'next/server';
import { gate } from '@/lib/route-gate';

export default function proxy(request: NextRequest) {
  const result = gate(request.nextUrl.pathname, request.nextUrl.search, Boolean(getSessionCookie(request)));
  if (result === 'next') return NextResponse.next();
  if (result === 'unauthorized') return NextResponse.json({ error: 'Sign in first' }, { status: 401 });
  const login = new URL('/sign-in', request.url);
  if (result.signIn) login.searchParams.set('next', result.signIn);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
};
