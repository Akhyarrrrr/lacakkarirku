import type { Flag } from './fit/flags';

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const WINDOW_DAYS = 14;

export function ago(date: Date | string | null, now = new Date()): string {
  if (!date) return 'date unknown';
  const ms = now.getTime() - new Date(date).getTime();
  if (ms < MIN) return 'just now';
  if (ms < HOUR) return `${Math.floor(ms / MIN)} min ago`;
  if (ms < DAY) return `${Math.floor(ms / HOUR)} h ago`;
  return `${Math.floor(ms / DAY)} d ago`;
}

/** How far a posting is through the 14-day inbox window, 0..1; drawn as a rule of that length. */
export function ageFraction(date: Date | string | null, now = new Date()): number {
  if (!date) return 1;
  return Math.min(1, Math.max(0, (now.getTime() - new Date(date).getTime()) / (WINDOW_DAYS * DAY)));
}

export function sourcesLine(sources: string[]): string {
  if (sources.length < 2) return sources[0] ?? '';
  return `${sources.slice(0, -1).join(', ')} and ${sources.at(-1)}`;
}

const FLAG_SENTENCES: Record<Flag, string> = {
  stale: 'Posted more than three weeks ago; it may be filled.',
  closed: 'The posting looks closed.',
  'onsite-elsewhere': 'On-site, outside the places you search.',
  'remote-restricted': 'Remote, but only for people in certain countries.',
  'too-senior': 'Asks for more seniority than your target level.',
  'excluded-keyword': 'Mentions a word you chose to exclude.',
};

export const flagSentence = (flag: Flag) => FLAG_SENTENCES[flag];

const MODE: Record<string, string> = { remote: 'Remote', hybrid: 'Hybrid', onsite: 'On-site' };

/** Location with the work mode, without repeating it when the location already says it. */
export function placeLine(location: string, workMode: string): string {
  const mode = MODE[workMode];
  if (!mode || new RegExp(mode.replace('-', '.?'), 'i').test(location)) return location || mode || '';
  return location ? `${mode} · ${location}` : mode;
}

export const shortDate = (d: Date | string) =>
  new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Asia/Jakarta' });

const millions = (n: number) => `${Number((n / 1_000_000).toFixed(1))}`;

export function salaryLine(min: number | null, max: number | null, currency: string | null): string | null {
  if (!min && !max) return null;
  const cur = currency || 'IDR';
  if (cur === 'IDR' && (min ?? max ?? 0) >= 1_000_000) {
    const range = min && max && min !== max ? `${millions(min)}–${millions(max)}` : millions((min || max)!);
    return `IDR ${range} million / month`;
  }
  const f = (n: number) => n.toLocaleString('en-US');
  return min && max && min !== max ? `${cur} ${f(min)}–${f(max)}` : `${cur} ${f((min || max)!)}`;
}

const FIT_LABELS = ['', 'Poor fit', 'Weak fit', 'Worth a look', 'Good fit', 'Strong fit'];
export const fitLabel = (fit: number | null) => (fit ? FIT_LABELS[fit] : 'Not scored yet');

const METHOD_LABELS: Record<string, string> = {
  rules: 'Scored by rules from your skills and search profile',
  ai: 'Scored by an AI read of the posting against your CV',
  'career-ops': 'Scored by a career-ops deep evaluation',
};
export const methodLine = (method: string | null) => METHOD_LABELS[method ?? ''] ?? METHOD_LABELS.rules;
