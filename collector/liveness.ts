import { sql } from 'drizzle-orm';
import { db } from '../src/lib/db';
import { sleep } from '../src/lib/sources/http';
import { isSafeUrl } from '../src/lib/safe-url';
import { fetchPublicHtml } from '../src/lib/safe-fetch';
import { stripHtml } from '../src/lib/html';
import { agentReach } from './agent-reach';

const CLOSED = [
  /no longer accepting applications/i,
  /tidak lagi menerima lamaran/i,
  /this job has expired/i,
  /job (is )?(no longer|not) available/i,
  /lowongan ini sudah ditutup/i,
  /lowongan (ini )?(telah|sudah) (ditutup|berakhir)/i,
  /position has been filled/i,
];

export function isClosedText(text: string): boolean {
  return CLOSED.some((pattern) => pattern.test(text));
}

type Verdict = 'open' | 'closed' | null;

async function readPosting(link: string): Promise<Verdict> {
  if (!isSafeUrl(link)) return null;
  const linkedinId = link.includes('linkedin.com/jobs/view/') ? link.match(/(\d{6,})\/?$/)?.[1] : null;
  const url = linkedinId ? `https://www.linkedin.com/jobs-guest/jobs/api/jobPosting/${linkedinId}` : link;
  try {
    return isClosedText(stripHtml(await fetchPublicHtml(url))) ? 'closed' : 'open';
  } catch (e) {
    const message = e instanceof Error ? e.message : '';
    if (/answered (404|410)/.test(message)) return 'closed';
    if (linkedinId) return null; // rate-limited: try again next run
  }
  try {
    const page = await agentReach(['web', 'read', link], 60_000);
    const text = (Array.isArray(page.items) ? page.items : []).map((i) => String((i as { text?: unknown }).text ?? '')).join(' ');
    return text ? (isClosedText(text) ? 'closed' : 'open') : null;
  } catch {
    return null;
  }
}

/** Re-reads saved jobs and strong inbox matches once a day and marks closed postings. */
export async function checkLiveness(limit = 30): Promise<number> {
  const due = await db.execute(sql`
    select j.id, j.link from jobs j
    where j.is_demo = false
      and (j.live_checked_at is null or j.live_checked_at < now() - interval '24 hours')
      and (
        exists (select 1 from applications a where a.job_id = j.id and a.status = 'Saved')
        or (j.is_active and exists (select 1 from matches m where m.job_id = j.id and m.fit >= 4))
      )
    order by j.posted_at desc nulls last
    limit ${limit}`);
  let checked = 0;
  for (const row of due.rows as { id: string; link: string }[]) {
    const verdict = await readPosting(row.link);
    if (verdict) {
      await db.execute(sql`
        update jobs set live_status = ${verdict}, live_checked_at = now(),
          is_active = case when ${verdict} = 'closed' and not exists (select 1 from applications a where a.job_id = jobs.id) then false else is_active end
        where id = ${row.id}`);
      checked++;
    }
    await sleep(2000);
  }
  return checked;
}
