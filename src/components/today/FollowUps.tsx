import Link from 'next/link';
import type { FollowUp } from '@/lib/today';

function due(at: Date, now: Date) {
  const days = Math.floor((now.getTime() - at.getTime()) / 86_400_000);
  return days <= 0 ? 'today' : days === 1 ? '1 day late' : `${days} days late`;
}

export function FollowUps({ items, now }: { items: FollowUp[]; now: Date }) {
  if (!items.length) return null;
  return (
    <section aria-labelledby="follow-ups" className="mt-5 border-2 border-pen bg-pen-wash/50 p-4">
      <h2 id="follow-ups" className="text-sm font-bold">Follow up {items.length === 1 ? 'on one application' : `on ${items.length} applications`}</h2>
      <ul className="mt-2 divide-y divide-rule-soft">
        {items.map((f) => (
          <li key={f.id}>
            <Link href={`/dashboard/applications/${f.id}`} className="flex min-h-11 items-center justify-between gap-3 py-2">
              <span className="min-w-0">
                <span className="block truncate font-semibold">{f.company}</span>
                <span className="meta block truncate">{f.title} · {f.status}</span>
              </span>
              <span className="num shrink-0 text-sm font-semibold text-pen">{due(f.followUpAt, now)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
