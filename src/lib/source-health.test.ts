import { test } from 'node:test';
import assert from 'node:assert/strict';
import { healthLine } from './source-health';

const now = new Date('2026-12-11T12:00:00Z');
const run = { source: 'LinkedIn', runner: 'laptop', startedAt: new Date('2026-12-11T09:00:00Z'), finishedAt: new Date('2026-12-11T09:01:00Z'), found: 40, inserted: 3, error: null as string | null, lastSuccessAt: null as Date | null };

test('a good run says what it found and when', () => {
  assert.deepEqual(healthLine(run, now), { ok: true, text: '40 found, 3 new · 2 h ago' });
});

test('errors are said in plain words with the last success', () => {
  const r = { ...run, error: 'HTTP 403 Forbidden', lastSuccessAt: new Date('2026-12-09T12:00:00Z') };
  assert.deepEqual(healthLine(r, now), { ok: false, text: 'Blocked by the site — last success 2 d ago' });
  assert.equal(healthLine({ ...r, error: 'The operation was aborted due to timeout' }, now).text, 'Timed out — last success 2 d ago');
  assert.equal(healthLine({ ...r, error: 'status 429', lastSuccessAt: null }, now).text, 'Rate-limited — no success yet');
  assert.equal(healthLine({ ...r, error: 'getaddrinfo ENOTFOUND x' }, now).text.startsWith('Could not reach the site'), true);
  assert.equal(healthLine({ ...r, error: 'TypeError: x is undefined' }, now).text.startsWith('Failed'), true);
});
