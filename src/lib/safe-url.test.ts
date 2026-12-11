import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isSafeUrl } from './safe-url';

test('allows public http(s) job links', () => {
  assert.equal(isSafeUrl('https://www.linkedin.com/jobs/view/123'), true);
  assert.equal(isSafeUrl('http://glints.com/id/opportunities/jobs/x/1'), true);
});

test('rejects local, private and odd targets', () => {
  for (const url of [
    'http://localhost:3000/',
    'http://127.0.0.1/',
    'http://10.0.0.5/admin',
    'http://192.168.1.1/',
    'http://172.16.4.2/',
    'http://169.254.169.254/latest/meta-data',
    'http://100.64.0.1/',
    'http://[::1]/',
    'http://0.0.0.0/',
    'http://router.local/',
    'https://user:pass@example.com/',
    'https://example.com:8443/',
    'file:///C:/Windows/win.ini',
    'javascript:alert(1)',
    'not a url',
  ]) {
    assert.equal(isSafeUrl(url), false, url);
  }
});

import { isPrivateIp, assertPublicHost } from './safe-url';

test('IPv4 hidden inside IPv6 forms is still private', () => {
  for (const url of ['http://[::ffff:127.0.0.1]/', 'http://[::ffff:7f00:1]/', 'http://[::ffff:a9fe:a9fe]/', 'http://[64:ff9b::7f00:1]/', 'http://[2002:7f00:1::]/', 'http://[::127.0.0.1]/']) {
    assert.equal(isSafeUrl(url), false, url);
  }
  assert.equal(isPrivateIp('2606:4700::6810:84e5'), false);
});

test('a public name that resolves to a private address is refused', async () => {
  const lookup = async () => [{ address: '127.0.0.1', family: 4 }];
  await assert.rejects(assertPublicHost('https://127.0.0.1.nip.io/x', lookup), /private/);
  const publicLookup = async () => [{ address: '104.16.132.229', family: 4 }];
  await assertPublicHost('https://example.com/x', publicLookup);
});
