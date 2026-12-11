// Creates (or updates) the public demo account and fills it with fictional jobs. Needs DEMO_EMAIL and DEMO_PASSWORD.
// Run: npx tsx scripts/seed-demo.ts   (writes to the database in DATABASE_URL)
import { config } from 'dotenv';

config({ path: '.env.local', quiet: true });
config({ quiet: true });

async function main() {
  const email = (process.env.DEMO_EMAIL || '').trim().toLowerCase();
  const password = process.env.DEMO_PASSWORD || '';
  if (!email || password.length < 12) throw new Error('Set DEMO_EMAIL and a DEMO_PASSWORD of 12+ characters');

  const { eq, and } = await import('drizzle-orm');
  const { db } = await import('../src/lib/db');
  const { authAccounts, authUsers } = await import('../src/lib/schema');
  const { betterAuthInstance } = await import('../src/lib/auth');
  const { resetDemo } = await import('../src/lib/demo/reset');

  // Inserted directly: going through sign-up would email a verification link and needs the address on the allow-list.
  const hash = await (await betterAuthInstance.$context).password.hash(password);
  let [user] = await db.select({ id: authUsers.id }).from(authUsers).where(eq(authUsers.email, email));
  if (!user) {
    user = { id: crypto.randomUUID() };
    await db.insert(authUsers).values({ id: user.id, name: 'Demo', email, emailVerified: true });
    await db.insert(authAccounts).values({ id: crypto.randomUUID(), accountId: user.id, providerId: 'credential', userId: user.id, password: hash });
    console.log('demo account created');
  } else {
    await db.update(authAccounts).set({ password: hash, updatedAt: new Date() }).where(and(eq(authAccounts.userId, user.id), eq(authAccounts.providerId, 'credential')));
    console.log('demo account password updated');
  }
  console.log('demo reset:', await resetDemo());
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => setTimeout(() => process.exit(), 100));
