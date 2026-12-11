// Laptop collector: sources that need a home IP or local tools. Run by Task Scheduler every 2 hours.
import { config } from 'dotenv';

config({ path: '.env.local', quiet: true });
config({ quiet: true });

const stamp = () => new Date().toISOString();

async function step(name: string, fn: () => Promise<unknown>) {
  try {
    const result = await fn();
    console.log(`${stamp()} ${name}: ${typeof result === 'number' || typeof result === 'string' ? result : 'done'}`);
  } catch (e) {
    console.error(`${stamp()} ${name} failed: ${e instanceof Error ? e.message : e}`);
  }
}

async function main() {
  const { getSearchProfile } = await import('../src/lib/profile');
  const { runSources } = await import('../src/lib/sources');
  const { linkedinSource } = await import('./linkedin');
  const { glintsSource } = await import('./glints');
  const { redditSource } = await import('./reddit');
  const { checkLiveness } = await import('./liveness');
  const { db } = await import('../src/lib/db');
  const { authUsers } = await import('../src/lib/schema');
  const { scoreJobsForUser } = await import('../src/lib/fit/run');
  const { sendInstantAlerts } = await import('../src/lib/push');
  const { demoEmail } = await import('../src/lib/demo');
  const { syncCareerOps } = await import('./career-ops');

  console.log(`${stamp()} collector start`);
  const started = new Date();
  await step('sources', async () => runSources([linkedinSource, glintsSource, redditSource], await getSearchProfile()));
  // Strong new fits should not wait for tomorrow's digest.
  await step('instant alerts', async () => {
    let sent = 0;
    for (const user of await db.select({ id: authUsers.id, email: authUsers.email }).from(authUsers)) {
      if (user.email.toLowerCase() === demoEmail()) continue;
      await scoreJobsForUser(user.id, started);
      sent += await sendInstantAlerts(user.id, started);
    }
    return sent;
  });
  await step('liveness', () => checkLiveness());
  await step('career-ops', async () => JSON.stringify(await syncCareerOps()));
  console.log(`${stamp()} collector end`);
}

main()
  .catch((e) => console.error(`${stamp()} collector crashed:`, e))
  .finally(() => process.exit(0));
