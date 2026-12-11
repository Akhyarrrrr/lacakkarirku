import { sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { healthLine, type SourceRunSummary } from '@/lib/source-health';

const RUNNER: Record<string, string> = { server: 'server', laptop: 'laptop', email: 'email', manual: 'link' };

export async function SourcesHealth() {
  const result = await db.execute(sql`
    select distinct on (s.source) s.source, s.runner,
      extract(epoch from s.started_at) * 1000 as "startedAt", extract(epoch from s.finished_at) * 1000 as "finishedAt",
      s.found, s.inserted, s.error,
      extract(epoch from (select max(o.finished_at) from source_runs o where o.source = s.source and o.error is null)) * 1000 as "lastSuccessAt"
    from source_runs s
    order by s.source, s.started_at desc`);
  const now = new Date();
  // Timestamps go out as epoch milliseconds: the columns have no time zone and hold UTC.
  const runs = (result.rows as Record<string, unknown>[]).map(
    (r) =>
      ({
        ...r,
        startedAt: new Date(Number(r.startedAt)),
        finishedAt: r.finishedAt == null ? null : new Date(Number(r.finishedAt)),
        lastSuccessAt: r.lastSuccessAt == null ? null : new Date(Number(r.lastSuccessAt)),
      }) as SourceRunSummary,
  );
  if (!runs.length) return <p className="meta">No collection has run yet.</p>;
  return (
    <ul className="border-t border-rule-soft">
      {runs.map((r) => {
        const line = healthLine(r, now);
        return (
          <li key={r.source} className="flex items-baseline justify-between gap-3 border-b border-rule-soft py-3">
            <span className="min-w-0">
              <span className="font-semibold">{r.source}</span>
              <span className="ml-2 text-xs text-ink-faint">{RUNNER[r.runner] ?? r.runner}</span>
            </span>
            <span className={`num shrink-0 text-right text-sm ${line.ok ? 'text-ink-soft' : 'font-semibold text-notice'}`}>{line.text}</span>
          </li>
        );
      })}
    </ul>
  );
}
