import { desc, eq, ne, or, isNull } from 'drizzle-orm';
import { db } from '@/lib/db';
import { authUsers, careerProfiles, cvData } from '@/lib/schema';
import { asStringArray } from '@/lib/cv-types';
import { mergeProfiles } from '@/lib/profile-merge';
import type { SearchProfile } from '@/lib/jobs/types';

const demoEmail = () => (process.env.DEMO_EMAIL || '').toLowerCase();

export async function getSearchProfile(): Promise<SearchProfile> {
  const rows = await db
    .select({
      keywords: careerProfiles.keywords,
      locations: careerProfiles.locations,
      excludeKeywords: careerProfiles.excludeKeywords,
      targetLevel: careerProfiles.targetLevel,
      skills: careerProfiles.skills,
    })
    .from(careerProfiles)
    .leftJoin(authUsers, eq(authUsers.id, careerProfiles.userId))
    .where(or(isNull(authUsers.email), ne(authUsers.email, demoEmail())));
  const cvs = await db
    .select({ skills: cvData.skills })
    .from(cvData)
    .leftJoin(authUsers, eq(authUsers.id, cvData.userId))
    .where(or(isNull(authUsers.email), ne(authUsers.email, demoEmail())))
    .orderBy(desc(cvData.isDefault), desc(cvData.updatedAt))
    .limit(5);
  return mergeProfiles(rows, cvs.flatMap((cv) => asStringArray(cv.skills)));
}
