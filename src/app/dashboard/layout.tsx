import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import DashboardShell from '@/components/DashboardShell';
import { auth } from '@/lib/auth-session';

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  if (!(await auth()).userId) redirect('/sign-in');
  return <DashboardShell>{children}</DashboardShell>;
}
