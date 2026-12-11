import { sql } from 'drizzle-orm';
import { db } from '@/lib/db';

const DAY = 86_400_000;

/** Not seen for 14 days or detected closed → inactive. Inactive and unseen for 60 days → deleted, unless an application points at it. */
export async function expireJobs(now = new Date()): Promise<{ deactivated: number; deleted: number }> {
  const staleBefore = new Date(now.getTime() - 14 * DAY);
  const deleteBefore = new Date(now.getTime() - 60 * DAY);
  const deactivated = await db.execute(sql`
    update jobs set is_active = false, updated_at = ${now}
    where is_active = true and is_demo = false
      and (last_seen_at < ${staleBefore.toISOString()} or live_status = 'closed')
    returning id`);
  const doomed = sql`select id from jobs j
    where j.is_active = false and j.is_demo = false and j.last_seen_at < ${deleteBefore.toISOString()}
      and not exists (select 1 from applications a where a.job_id = j.id)`;
  const [, deleted] = await db.batch([
    db.execute(sql`delete from matches where job_id in (${doomed})`),
    db.execute(sql`delete from jobs where id in (${doomed}) returning id`),
  ]);
  return { deactivated: deactivated.rows.length, deleted: deleted.rows.length };
}
