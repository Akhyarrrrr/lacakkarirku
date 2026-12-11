// Runs every server source once against DATABASE_URL and prints the run records.
import { config } from 'dotenv';

config({ path: '.env.local', quiet: true });
config({ quiet: true });

async function main() {
  const { getSearchProfile } = await import('../src/lib/profile');
  const { runSources, serverSources } = await import('../src/lib/sources');
  const { db } = await import('../src/lib/db');
  const { sourceRuns } = await import('../src/lib/schema');
  const { desc, gte } = await import('drizzle-orm');
  const started = new Date();
  const profile = await getSearchProfile();
  console.log('profile keywords:', profile.keywords.join(', '));
  await runSources(serverSources, profile);
  const runs = await db.select().from(sourceRuns).where(gte(sourceRuns.startedAt, started)).orderBy(desc(sourceRuns.found));
  console.table(runs.map((r) => ({ source: r.source, found: r.found, inserted: r.inserted, updated: r.updated, error: r.error ?? '' })));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
