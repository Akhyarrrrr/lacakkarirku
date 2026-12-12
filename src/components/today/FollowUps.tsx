import Link from 'next/link';
import type { FollowUp } from '@/lib/today';

function due(at: Date, now: Date) {
  const days = Math.floor((now.getTime() - at.getTime()) / 86_400_000);
  return days <= 0 ? 'today' : days === 1 ? '1 day late' : `${days} days late`;
}

/** Due follow-ups as a sticky note on top of the day. */
export function FollowUps({ items, now }: { items: FollowUp[]; now: Date }) {
  if (!items.length) return null;
  return (
    <section aria-labelledby="follow-ups" className="postit mt-5 px-4 py-3">
      <h2 id="follow-ups" className="hand text-[24px]">Follow up!</h2>
      <ul className="mt-1 divide-y divide-ink/10">
        {items.map((f) => (
          <li key={f.id}>
            <Link href={`/dashboard/applications/${f.id}`} className="flex min-h-11 items-center justify-between gap-3 py-1.5">
              <span className="min-w-0">
                <span className="block truncate font-bold">{f.company}</span>
                <span className="block truncate text-sm text-ink-soft">{f.title} · {f.status}</span>
              </span>
              <span className="hand num shrink-0 text-xl text-pen">{due(f.followUpAt, now)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
