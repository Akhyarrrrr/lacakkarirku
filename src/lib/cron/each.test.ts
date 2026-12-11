import { test } from 'node:test';
import assert from 'node:assert/strict';
import { eachSettled } from './each';

test('one failing user does not stop the others', async () => {
  const ran: string[] = [];
  const errors = await eachSettled(['a', 'b', 'c'], (id) => id, async (id) => {
    if (id === 'b') throw new Error('db timeout');
    ran.push(id);
  });
  assert.deepEqual(ran, ['a', 'c']);
  assert.deepEqual(errors, { b: 'db timeout' });
});

test('no failures, no errors', async () => {
  assert.deepEqual(await eachSettled([1, 2], String, async () => {}), {});
});
