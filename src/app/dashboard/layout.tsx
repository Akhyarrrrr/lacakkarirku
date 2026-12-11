import DashboardShell from '@/components/DashboardShell';
import { auth } from '@/lib/auth-session';
import { redirect } from 'next/navigation';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  if (!(await auth()).userId) redirect('/sign-in');
  return <DashboardShell>{children}</DashboardShell>;
}
