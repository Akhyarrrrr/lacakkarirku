import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sortInbox, type InboxJob } from './inbox-sort';

const base: InboxJob = {
  id: 'x', title: 't', company: 'c', location: '', workMode: 'remote', remoteScope: 'worldwide', sources: ['A'],
  postedAt: new Date('2026-12-10T00:00:00Z'), link: 'https://a.com', fit: 3, reasons: [], flags: [], method: 'rules',
};
const job = (id: string, fit: number | null, posted: string | null): InboxJob => ({ ...base, id, fit, postedAt: posted ? new Date(posted) : null });

test('higher fit comes first', () => {
  assert.deepEqual(sortInbox([job('a', 4, '2026-12-10'), job('b', 5, '2026-12-01')]).map((j) => j.id), ['b', 'a']);
});

test('same fit: newer first', () => {
  assert.deepEqual(sortInbox([job('old', 4, '2026-12-01'), job('new', 4, '2026-12-09')]).map((j) => j.id), ['new', 'old']);
});

test('unscored jobs go last', () => {
  assert.deepEqual(sortInbox([job('none', null, '2026-12-10'), job('low', 1, '2026-12-01')]).map((j) => j.id), ['low', 'none']);
});
