import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ageFraction, ago, flagSentence, sourcesLine } from './job-display';

const now = new Date('2026-12-11T12:00:00Z');
const before = (ms: number) => new Date(now.getTime() - ms);

test('ago reads like a person would say it', () => {
  assert.equal(ago(before(30_000), now), 'just now');
  assert.equal(ago(before(12 * 60_000), now), '12 min ago');
  assert.equal(ago(before(3 * 3_600_000), now), '3 h ago');
  assert.equal(ago(before(2 * 86_400_000), now), '2 d ago');
  assert.equal(ago(null, now), 'date unknown');
});

test('sources join with "and"', () => {
  assert.equal(sourcesLine(['LinkedIn']), 'LinkedIn');
  assert.equal(sourcesLine(['LinkedIn', 'Glints']), 'LinkedIn and Glints');
  assert.equal(sourcesLine(['LinkedIn', 'Glints', 'Dealls']), 'LinkedIn, Glints and Dealls');
});

test('age rule grows over the 14-day window and stops at full', () => {
  assert.equal(ageFraction(now, now), 0);
  assert.equal(ageFraction(before(7 * 86_400_000), now), 0.5);
  assert.equal(ageFraction(before(30 * 86_400_000), now), 1);
  assert.equal(ageFraction(null, now), 1);
});

test('every flag has a plain sentence', () => {
  for (const f of ['stale', 'closed', 'onsite-elsewhere', 'remote-restricted', 'too-senior', 'excluded-keyword'] as const) {
    assert.ok(flagSentence(f).length > 10, f);
  }
});
