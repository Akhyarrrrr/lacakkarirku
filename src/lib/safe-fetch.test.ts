import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fetchPublicHtml, guardedLookup } from './safe-fetch';

const publicDns = async () => [{ address: '93.184.216.34', family: 4 }];

test('follows a redirect only to another public host', async () => {
  const calls: string[] = [];
  const fetchImpl = async (url: string | URL | Request) => {
    calls.push(String(url));
    return calls.length === 1
      ? new Response(null, { status: 302, headers: { location: 'http://127.0.0.1/admin' } })
      : new Response('<html>secret</html>');
  };
  await assert.rejects(fetchPublicHtml('https://jobs.example.com/a', { fetchImpl, lookup: publicDns }), /unsafe|private/);
  assert.equal(calls.length, 1);
});

test('stops reading past the size cap', async () => {
  const big = 'x'.repeat(3000);
  const fetchImpl = async () => new Response(big);
  await assert.rejects(fetchPublicHtml('https://jobs.example.com/a', { fetchImpl, lookup: publicDns, maxBytes: 1000 }), /too large/);
});

test('returns the page text', async () => {
  const fetchImpl = async () => new Response('<html>ok</html>');
  assert.equal(await fetchPublicHtml('https://jobs.example.com/a', { fetchImpl, lookup: publicDns }), '<html>ok</html>');
});

test('the connection itself refuses a host that resolves to a private address (DNS rebinding)', async () => {
  const lookup = guardedLookup(async () => [{ address: '10.0.0.5', family: 4 }]);
  const err = await new Promise<Error | null>((resolve) => lookup('rebind.example.com', { all: true }, (e) => resolve(e)));
  assert.match(String(err), /private/);
});

test('the connection lookup passes public addresses through', async () => {
  const lookup = guardedLookup(publicDns);
  const got = await new Promise<unknown>((resolve) => lookup('jobs.example.com', {}, (_e, address) => resolve(address)));
  assert.equal(got, '93.184.216.34');
});
