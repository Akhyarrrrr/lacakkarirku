import { and, desc, eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { BackButton } from '@/components/BackButton';
import CVUploadForm from '@/components/CVUploadForm';
import { auth } from '@/lib/auth-session';
import { asExperienceArray, asStringArray } from '@/lib/cv-types';
import { db } from '@/lib/db';
import { isDemoUser } from '@/lib/demo';
import { shortDate } from '@/lib/job-display';
import { cvData } from '@/lib/schema';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'CVs' };

async function makeDefault(formData: FormData) {
  'use server';
  const { userId } = await auth();
  const cvId = String(formData.get('cvId') || '');
  if (!userId || !cvId) return;
  const [owned] = await db.select({ id: cvData.id }).from(cvData).where(and(eq(cvData.id, cvId), eq(cvData.userId, userId)));
  if (!owned) return;
  await db.batch([
    db.update(cvData).set({ isDefault: false }).where(eq(cvData.userId, userId)),
    db.update(cvData).set({ isDefault: true }).where(eq(cvData.id, cvId)),
  ]);
  revalidatePath('/dashboard/cv');
}

export default async function CVPage() {
  const { userId } = await auth();
  if (!userId) redirect('/sign-in');
  const [cvs, demo] = await Promise.all([
    db.select().from(cvData).where(eq(cvData.userId, userId)).orderBy(desc(cvData.isDefault), desc(cvData.updatedAt)),
    isDemoUser(userId),
  ]);

  return (
    <>
      <BackButton fallback="/dashboard/profile" label="Me" />
      <header className="mt-2">
        <h1 className="head text-[length:var(--text-2xl)]">CVs</h1>
        <div className="mt-3 h-[var(--rule-heavy)] bg-ink" />
      </header>
      <p className="meta mt-4 max-w-prose">Every job is scored against the skills in your default CV. When you apply, you pick which CV you sent.</p>

      {cvs.length > 0 && (
        <ul className="mt-5 flex flex-col gap-3">
          {cvs.map((cv) => {
            const skills = asStringArray(cv.skills);
            const latest = asExperienceArray(cv.experience)[0];
            return (
              <li key={cv.id} className="box p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="head text-[length:var(--text-lg)]">{cv.name}</p>
                    <p className="meta">{cv.targetRole || 'No target role'} · read {cv.parsedAt ? shortDate(cv.parsedAt) : 'not yet'}</p>
                  </div>
                  {cv.isDefault ? (
                    <span className="chip shrink-0" aria-checked="true" role="note">Default</span>
                  ) : (
                    <form action={makeDefault}>
                      <input type="hidden" name="cvId" value={cv.id} />
                      <button className="btn btn-quiet -mr-3">Make default</button>
                    </form>
                  )}
                </div>
                {latest && <p className="mt-2 text-sm">Latest: {[latest.role, latest.company].filter(Boolean).join(' at ')}</p>}
                {skills.length > 0 && <p className="meta mt-2 line-clamp-2">{skills.join(' · ')}</p>}
              </li>
            );
          })}
        </ul>
      )}

      <h2 className="head mt-8 mb-3 text-[length:var(--text-lg)]">{cvs.length ? 'Add another CV' : 'Add your CV'}</h2>
      <CVUploadForm first={cvs.length === 0} readOnly={demo} />
    </>
  );
}
