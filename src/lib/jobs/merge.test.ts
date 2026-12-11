import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeJob } from './merge';
import { normalizeJob } from './normalize';

const incoming = (source: string, extra: Partial<Parameters<typeof normalizeJob>[0]> = {}) =>
  normalizeJob({ source, title: 'Frontend Engineer', company: 'Xendit', link: `https://${source}.com/1`, ...extra })!;

test('a new job is inserted with its source', () => {
  const r = mergeJob(null, incoming('LinkedIn'));
  assert.equal(r.action, 'insert');
  assert.deepEqual(r.sources, ['LinkedIn']);
});

test('a duplicate from another source adds that source', () => {
  const r = mergeJob({ sources: ['LinkedIn'], postedAt: null, description: null }, incoming('Glints'));
  assert.equal(r.action, 'update');
  assert.deepEqual(r.sources, ['LinkedIn', 'Glints']);
});

test('seeing the same source again does not duplicate it', () => {
  const r = mergeJob({ sources: ['LinkedIn'], postedAt: null, description: null }, incoming('LinkedIn'));
  assert.deepEqual(r.sources, ['LinkedIn']);
});

test('keeps the earlier posted date', () => {
  const early = new Date('2026-12-01T00:00:00Z');
  const r = mergeJob({ sources: ['A'], postedAt: early, description: null }, incoming('B', { postedAt: '2026-12-05T00:00:00Z' }));
  assert.equal(r.postedAt?.toISOString(), early.toISOString());
  const r2 = mergeJob({ sources: ['A'], postedAt: null, description: null }, incoming('B', { postedAt: '2026-12-05T00:00:00Z' }));
  assert.equal(r2.postedAt?.toISOString(), '2026-12-05T00:00:00.000Z');
});

test('keeps the longer description', () => {
  const r = mergeJob({ sources: ['A'], postedAt: null, description: 'long description here' }, incoming('B', { description: 'short' }));
  assert.equal(r.description, 'long description here');
  const r2 = mergeJob({ sources: ['A'], postedAt: null, description: 'x' }, incoming('B', { description: 'much longer text' }));
  assert.equal(r2.description, 'much longer text');
});
