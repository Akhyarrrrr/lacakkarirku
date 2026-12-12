'use client';

import { CalendarDays, CircleUserRound, ListChecks, Plus, Search, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

type Tab = { name: string; href: string; icon: LucideIcon };
const TODAY: Tab = { name: 'Today', href: '/dashboard', icon: CalendarDays };
const SEARCH: Tab = { name: 'Search', href: '/dashboard/jobs', icon: Search };
const ADD: Tab = { name: 'Add from link', href: '/dashboard/add', icon: Plus };
const APPS: Tab = { name: 'Applications', href: '/dashboard/applications', icon: ListChecks };
const ME: Tab = { name: 'Me', href: '/dashboard/profile', icon: CircleUserRound };

const ME_PATHS = ['/dashboard/profile', '/dashboard/cv'];

function isActive(pathname: string, href: string) {
  if (href === '/dashboard') return pathname === href;
  if (href === '/dashboard/profile') return ME_PATHS.some((p) => pathname.startsWith(p));
  return pathname.startsWith(href);
}

export default function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  useEffect(() => {
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
  }, []);

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:px-5 lg:py-8">
        <Link href="/dashboard" className="head px-3 text-[22px]">
          <span className="mark mark-sky">LacakKarirku</span>
        </Link>
        <nav aria-label="Main" className="mt-10 flex flex-col gap-1.5">
          {[TODAY, SEARCH, APPS, ME, ADD].map(({ name, href, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-11 items-center gap-3 rounded-[var(--radius-control)] border-2 px-3 font-semibold transition-colors ${active ? 'border-ink bg-lemon font-bold text-ink' : 'border-transparent text-ink-soft hover:bg-paper-sunk'}`}
              >
                <Icon size={20} strokeWidth={active ? 2.4 : 2} aria-hidden />
                {name}
              </Link>
            );
          })}
        </nav>
      </aside>

      <main className="mx-auto w-full max-w-2xl px-4 pt-[max(env(safe-area-inset-top),16px)] pb-[calc(88px+env(safe-area-inset-bottom))] lg:px-10 lg:pt-10 lg:pb-16">
        {children}
      </main>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-ink bg-paper pb-[env(safe-area-inset-bottom)] lg:hidden">
        <ul className="mx-auto grid max-w-2xl grid-cols-5 px-1">
          {[TODAY, SEARCH, ADD, APPS, ME].map(({ name, href, icon: Icon }) => {
            const active = isActive(pathname, href);
            const add = href === ADD.href;
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  aria-label={add ? name : undefined}
                  className={`flex h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${active ? 'text-ink' : 'text-ink-faint'}`}
                >
                  {add ? (
                    <span className="grid h-11 w-12 place-items-center rounded-[14px] bg-ink text-paper">
                      <Plus size={24} strokeWidth={2.6} aria-hidden />
                    </span>
                  ) : (
                    <>
                      <span className={`grid h-8 w-12 place-items-center rounded-[10px] transition-colors ${active ? 'bg-lemon' : ''}`}>
                        <Icon size={22} strokeWidth={active ? 2.4 : 2} aria-hidden />
                      </span>
                      {name}
                    </>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
