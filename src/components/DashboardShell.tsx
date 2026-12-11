'use client';

import { CircleUserRound, ListChecks, Newspaper, Search, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

const TABS: { name: string; href: string; icon: LucideIcon }[] = [
  { name: 'Today', href: '/dashboard', icon: Newspaper },
  { name: 'Search', href: '/dashboard/jobs', icon: Search },
  { name: 'Applications', href: '/dashboard/applications', icon: ListChecks },
  { name: 'Me', href: '/dashboard/profile', icon: CircleUserRound },
];

const ME_PATHS = ['/dashboard/profile', '/dashboard/cv'];

function isActive(pathname: string, href: string) {
  if (href === '/dashboard') return pathname === href;
  if (href === '/dashboard/profile') return ME_PATHS.some((p) => pathname.startsWith(p));
  if (href === '/dashboard/jobs') return pathname.startsWith(href) || pathname.startsWith('/dashboard/add');
  return pathname.startsWith(href);
}

export default function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  useEffect(() => {
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
  }, []);

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[232px_1fr]">
      <aside className="hidden lg:flex lg:sticky lg:top-0 lg:h-dvh lg:flex-col lg:border-r-2 lg:border-ink lg:px-5 lg:py-8">
        <Link href="/dashboard" className="head text-2xl">LacakKarirku</Link>
        <nav aria-label="Main" className="mt-10 flex flex-col gap-1">
          {TABS.map(({ name, href, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-11 items-center gap-3 rounded-[var(--radius-control)] px-3 font-semibold ${active ? 'bg-pen-wash text-ink' : 'text-ink-soft hover:bg-paper-sunk'}`}
              >
                <Icon size={20} strokeWidth={active ? 2.4 : 1.8} aria-hidden />
                {name}
              </Link>
            );
          })}
        </nav>
      </aside>

      <main className="mx-auto w-full max-w-2xl px-4 pt-[max(env(safe-area-inset-top),16px)] pb-[calc(84px+env(safe-area-inset-bottom))] lg:px-10 lg:pt-10 lg:pb-16">
        {children}
      </main>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-ink bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm lg:hidden"
      >
        <ul className="mx-auto grid max-w-2xl grid-cols-4">
          {TABS.map(({ name, href, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={`relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold ${active ? 'text-ink' : 'text-ink-faint'}`}
                >
                  {active && <span aria-hidden className="absolute top-0 h-[3px] w-8 rounded-b bg-pen" />}
                  <Icon size={22} strokeWidth={active ? 2.4 : 1.8} aria-hidden />
                  {name}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
