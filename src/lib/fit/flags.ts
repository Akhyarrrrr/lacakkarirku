import type { RemoteScope, SearchProfile, WorkMode } from '../jobs/types';

export type Flag = 'stale' | 'closed' | 'onsite-elsewhere' | 'remote-restricted' | 'too-senior' | 'excluded-keyword';

export type FlagInput = {
  postedAt: Date | null;
  firstSeenAt: Date;
  liveStatus: string;
  workMode: WorkMode;
  remoteScope: RemoteScope;
  location: string;
  title: string;
  description: string;
};

const DAY = 86_400_000;
const INDONESIAN_PLACES =
  /indonesia|jakarta|bogor|depok|tangerang|bekasi|bandung|cimahi|surabaya|sidoarjo|gresik|malang|yogyakarta|jogja|sleman|bantul|semarang|solo|surakarta|medan|bali|denpasar|badung|makassar|palembang|batam|aceh|pekanbaru|padang|balikpapan|samarinda|manado|lampung|pontianak|banjarmasin|cirebon|tasikmalaya|kediri|jember|purwokerto|kab\.|kota |jawa|sumatera|kalimantan|sulawesi|banten|riau|papua|ntb|ntt/;

/** Whether a job location sits inside one of the target places ("Indonesia" also covers its cities). */
function inTarget(place: string, targets: string[]) {
  return targets.some((t) => place.includes(t) || (t === 'indonesia' && INDONESIAN_PLACES.test(place)));
}
const TITLE_RANK: [RegExp, number][] = [
  [/\b(principal|distinguished|head of|director|vp|chief)\b/i, 4],
  [/\b(staff|lead|architect|manager)\b/i, 3],
  [/\b(senior|sr\.?)\b/i, 2],
];
const LEVEL_LIMIT = { junior: { rank: 1, years: 4 }, mid: { rank: 2, years: 6 }, senior: { rank: 3, years: 10 } };

const YEARS = /(\d{1,2})\s*(?:\+|-\s*\d{1,2})?\s*(?:years?|yrs?|tahun)/gi;
const EXPERIENCE_CONTEXT = /(experience|pengalaman|exp\b|building|developing|working|professional|in (?:a|the) (?:similar|related))/i;
const MINIMUM_BEFORE = /(minimal|minimum|min\.?|at least|paling sedikit|requires?|required)\s*$/i;

/** Smallest "N years" / "N tahun" experience requirement in the text, or null. */
export function requiredYears(text: string): number | null {
  const found: number[] = [];
  for (const m of text.matchAll(YEARS)) {
    const at = m.index ?? 0;
    const before = text.slice(Math.max(0, at - 20), at);
    const after = text.slice(at + m[0].length, at + m[0].length + 40);
    const n = Number(m[1]);
    if (n > 0 && n < 30 && (MINIMUM_BEFORE.test(before) || EXPERIENCE_CONTEXT.test(after))) found.push(n);
  }
  return found.length ? Math.min(...found) : null;
}

export function jobFlags(job: FlagInput, profile: SearchProfile, now: Date): Flag[] {
  const flags: Flag[] = [];
  const posted = job.postedAt ?? job.firstSeenAt;
  if (now.getTime() - posted.getTime() > 14 * DAY) flags.push('stale');
  if (job.liveStatus === 'closed') flags.push('closed');

  const place = job.location.toLowerCase();
  const targets = profile.locations.filter((l) => !/remote/i.test(l)).map((l) => l.toLowerCase());
  const officeBound =
    job.workMode === 'onsite' ||
    job.workMode === 'hybrid' ||
    (job.workMode === 'unknown' && job.remoteScope === 'unknown' && place.trim() !== '' && !/remote|anywhere|wfh/.test(place));
  if (officeBound && targets.length && !inTarget(place, targets)) flags.push('onsite-elsewhere');
  if (job.remoteScope === 'restricted') flags.push('remote-restricted');

  const limit = LEVEL_LIMIT[profile.level ?? 'junior'];
  const rank = TITLE_RANK.find(([pattern]) => pattern.test(job.title))?.[1] ?? 1;
  const years = requiredYears(`${job.title} ${job.description}`);
  if (rank > limit.rank || (years !== null && years > limit.years)) flags.push('too-senior');

  const title = job.title.toLowerCase();
  if (profile.excludeKeywords.some((k) => k && title.includes(k.toLowerCase()))) flags.push('excluded-keyword');
  return flags;
}
