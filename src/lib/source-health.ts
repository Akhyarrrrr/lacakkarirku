import { ago } from './job-display';

export type SourceRunSummary = {
  source: string;
  runner: string;
  startedAt: Date;
  finishedAt: Date | null;
  found: number;
  inserted: number;
  error: string | null;
  lastSuccessAt: Date | null;
};

function plainError(error: string) {
  if (/\b40[13]\b|forbidden|blocked|captcha|cloudflare|denied/i.test(error)) return 'Blocked by the site';
  if (/\b429\b|rate.?limit|too many/i.test(error)) return 'Rate-limited';
  if (/time.?out|timed out|ETIMEDOUT|abort/i.test(error)) return 'Timed out';
  if (/ENOTFOUND|EAI_AGAIN|ECONNRE|fetch failed|network|socket/i.test(error)) return 'Could not reach the site';
  return 'Failed';
}

export function healthLine(r: SourceRunSummary, now = new Date()): { ok: boolean; text: string } {
  if (!r.error) return { ok: true, text: `${r.found} found, ${r.inserted} new · ${ago(r.finishedAt ?? r.startedAt, now)}` };
  const last = r.lastSuccessAt ? `last success ${ago(r.lastSuccessAt, now)}` : 'no success yet';
  return { ok: false, text: `${plainError(r.error)} — ${last}` };
}
