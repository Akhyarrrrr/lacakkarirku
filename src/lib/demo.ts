import { eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { authUsers } from '@/lib/schema';

export const demoEmail = () => (process.env.DEMO_EMAIL || '').trim().toLowerCase();

export async function isDemoUser(userId: string): Promise<boolean> {
  const email = demoEmail();
  if (!email) return false;
  const [user] = await db.select({ email: authUsers.email }).from(authUsers).where(eq(authUsers.id, userId));
  return user?.email.toLowerCase() === email;
}
