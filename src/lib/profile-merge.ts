import type { SearchProfile } from './jobs/types';

export const DEFAULT_PROFILE: SearchProfile = {
  keywords: ['frontend', 'fullstack', 'react', 'next.js', 'software engineer', 'web developer'],
  locations: ['Indonesia', 'Remote'],
  excludeKeywords: ['principal', 'staff engineer', 'intern'],
  level: 'junior',
  skills: [],
};

export type ProfileRow = {
  keywords: string[] | null;
  locations: string[] | null;
  excludeKeywords: string[] | null;
  targetLevel: string | null;
  skills: string[] | null;
};

const uniq = (items: string[]) => [...new Set(items.map((i) => i.trim()).filter(Boolean))];

export function mergeProfiles(rows: ProfileRow[], cvSkills: string[]): SearchProfile {
  const keywords = uniq(rows.flatMap((r) => r.keywords ?? []).map((k) => k.toLowerCase()));
  const locations = uniq(rows.flatMap((r) => r.locations ?? []));
  const excludeKeywords = uniq(rows.flatMap((r) => r.excludeKeywords ?? []).map((k) => k.toLowerCase()));
  const level = rows.map((r) => r.targetLevel?.toLowerCase()).find((l) => l === 'junior' || l === 'mid' || l === 'senior');
  const skills = uniq([...rows.flatMap((r) => r.skills ?? []), ...cvSkills].map((s) => s.toLowerCase()));
  return {
    keywords: keywords.length ? keywords : DEFAULT_PROFILE.keywords,
    locations: locations.length ? locations : DEFAULT_PROFILE.locations,
    excludeKeywords: excludeKeywords.length ? excludeKeywords : DEFAULT_PROFILE.excludeKeywords,
    level: (level as SearchProfile['level']) ?? DEFAULT_PROFILE.level,
    skills,
  };
}
