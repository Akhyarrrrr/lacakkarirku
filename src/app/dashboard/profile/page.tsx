import { count, eq } from 'drizzle-orm';
import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import CareerProfileForm from '@/components/CareerProfileForm';
import { InstallGuide } from '@/components/me/InstallGuide';
import { ShortcutGuide } from '@/components/me/ShortcutGuide';
import { SignOutButton } from '@/components/me/SignOutButton';
import { SourcesHealth } from '@/components/me/SourcesHealth';
import { ThemeToggle } from '@/components/me/ThemeToggle';
import { currentUser } from '@/lib/auth-session';
import { db } from '@/lib/db';
import { isDemoUser } from '@/lib/demo';
import { careerProfiles, cvData } from '@/lib/schema';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Me' };

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-10 first-of-type:mt-6">
      <h2 id={id} className="head mb-4 text-[length:var(--text-lg)]">{title}</h2>
      {children}
    </section>
  );
}

export default async function MePage() {
  const user = await currentUser();
  if (!user) redirect('/sign-in');
  const [[profile], [{ cvs }], demo] = await Promise.all([
    db.select().from(careerProfiles).where(eq(careerProfiles.userId, user.id)),
    db.select({ cvs: count() }).from(cvData).where(eq(cvData.userId, user.id)),
    isDemoUser(user.id),
  ]);
  const origin = process.env.BETTER_AUTH_URL || 'https://lacakkarirku.vercel.app';

  return (
    <>
      <header>
        <h1 className="head text-[length:var(--text-2xl)]">Me</h1>
        <div className="mt-3 h-[var(--rule-heavy)] bg-ink" />
      </header>

      <Section id="look-for" title="What to look for">
        <CareerProfileForm
          readOnly={demo}
          initial={{
            keywords: profile?.keywords ?? [],
            skills: profile?.skills ?? [],
            locations: profile?.locations ?? [],
            excludeKeywords: profile?.excludeKeywords ?? [],
            targetLevel: profile?.targetLevel ?? null,
          }}
        />
      </Section>

      <Section id="cvs" title="CVs">
        <Link href="/dashboard/cv" className="box flex min-h-14 items-center justify-between px-4">
          <span>
            <span className="font-semibold num">{cvs === 0 ? 'No CV yet' : `${cvs} ${cvs === 1 ? 'CV' : 'CVs'}`}</span>
            <span className="meta block">{cvs === 0 ? 'Upload a PDF to score jobs against it' : 'Upload, rename or pick the default'}</span>
          </span>
          <ChevronRight size={20} aria-hidden />
        </Link>
      </Section>

      <Section id="notifications" title="Notifications">
        {demo ? <p className="meta">Notifications are off in the demo.</p> : <InstallGuide />}
      </Section>

      <Section id="shortcut" title="Add jobs from other apps">
        <ShortcutGuide origin={origin} />
      </Section>

      <Section id="sources" title="Sources">
        <SourcesHealth />
      </Section>

      <Section id="appearance" title="Appearance">
        <ThemeToggle />
      </Section>

      <Section id="account" title="Account">
        <p className="meta mb-3">Signed in as {user.email}</p>
        <SignOutButton />
      </Section>
    </>
  );
}
