import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addEvent, readEvents, type AppEvent } from './application-events';

const ev = (at: string, text = 'x'): AppEvent => ({ at, kind: 'status', text });

test('an out-of-order event lands in time order', () => {
  const list = addEvent([ev('2026-12-01T00:00:00Z', 'a'), ev('2026-12-05T00:00:00Z', 'c')], ev('2026-12-03T00:00:00Z', 'b'));
  assert.deepEqual(list.map((e) => e.text), ['a', 'b', 'c']);
});

test('the 201st event drops the oldest', () => {
  let list: AppEvent[] = [];
  for (let i = 0; i < 200; i++) list = addEvent(list, ev(new Date(Date.UTC(2026, 0, 1, 0, i)).toISOString(), String(i)));
  list = addEvent(list, ev('2027-01-01T00:00:00Z', 'new'));
  assert.equal(list.length, 200);
  assert.equal(list[0].text, '1');
  assert.equal(list.at(-1)?.text, 'new');
});

test('stored events are read defensively', () => {
  const read = readEvents([ev('2026-12-01T00:00:00Z'), { at: 'nope', kind: 'status', text: 'x' }, { at: '2026-12-02T00:00:00Z', kind: 'hack', text: 'x' }, 'junk', null]);
  assert.equal(read.length, 1);
  assert.deepEqual(readEvents('not an array'), []);
});
