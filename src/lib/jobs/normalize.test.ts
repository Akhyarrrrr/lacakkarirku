import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanLink, detectRemoteScope, detectWorkMode, fingerprint, normalizeJob } from './normalize';

test('same role from three sources shares one fingerprint', () => {
  const a = fingerprint('Xendit', 'Frontend Engineer');
  assert.equal(fingerprint('XENDIT ', 'Front-End Engineer (Remote)'), a);
  assert.equal(fingerprint('Xendit', 'Frontend Engineer - Jakarta'), a);
});

test('company legal suffixes do not split a job', () => {
  assert.equal(fingerprint('PT Xendit Indonesia', 'Frontend Engineer'), fingerprint('Xendit', 'Frontend Engineer'));
  assert.equal(fingerprint('Acme, Inc.', 'Full Stack Developer'), fingerprint('Acme', 'Full-Stack Developer'));
});

test('different roles and seniority stay apart', () => {
  const a = fingerprint('Xendit', 'Frontend Engineer');
  assert.notEqual(fingerprint('Xendit', 'Backend Engineer'), a);
  assert.notEqual(fingerprint('Xendit', 'Senior Frontend Engineer'), a);
});

test('detects remote scope in English and Indonesian postings', () => {
  assert.equal(detectRemoteScope('Remote (Indonesia)'), 'indonesia');
  assert.equal(detectRemoteScope('Remote - Worldwide'), 'worldwide');
  assert.equal(detectRemoteScope('Anywhere in the world'), 'worldwide');
  assert.equal(detectRemoteScope('Remote, US only'), 'restricted');
  assert.equal(detectRemoteScope('Remote - EMEA'), 'restricted');
  assert.equal(detectRemoteScope('Jakarta Selatan'), 'unknown');
});

test('remote limited to a region outside Asia is restricted', () => {
  assert.equal(detectRemoteScope('Remote, U.S.'), 'restricted');
  assert.equal(detectRemoteScope('Americas Remote'), 'restricted');
  assert.equal(detectRemoteScope('Remote (Australia, Japan, Singapore)'), 'restricted');
  assert.equal(detectRemoteScope('Remote (Indonesia, Malaysia)'), 'indonesia');
  assert.equal(detectRemoteScope('Remote'), 'unknown');
  assert.equal(detectRemoteScope('Remote (Armenia)'), 'restricted');
  assert.equal(detectRemoteScope('Remote (Thailand)'), 'restricted');
  assert.equal(detectRemoteScope('Remote (Worldwide)'), 'worldwide');
});

test('a US-based company hiring worldwide is not restricted', () => {
  assert.equal(detectRemoteScope('Remote - Worldwide Remote Front-End Developer - Worldwide - US-Based Company'), 'worldwide');
  assert.equal(detectRemoteScope('Remote, must be based in the US'), 'restricted');
});

test('detects work mode including Indonesian phrases', () => {
  assert.equal(detectWorkMode('WFH'), 'remote');
  assert.equal(detectWorkMode('Hybrid - Jakarta'), 'hybrid');
  assert.equal(detectWorkMode('Kerja dari kantor, Jakarta'), 'onsite');
  assert.equal(detectWorkMode(''), 'unknown');
});

test('strips tracking parameters from links', () => {
  assert.equal(
    cleanLink('https://id.linkedin.com/jobs/view/x-123?refId=a&trackingId=b'),
    'https://id.linkedin.com/jobs/view/x-123',
  );
  assert.equal(cleanLink('https://a.com/job?id=7&utm_source=x'), 'https://a.com/job?id=7');
});

test('rejects jobs without a title or with a non-http link', () => {
  assert.equal(normalizeJob({ source: 'x', title: '', company: 'a', link: 'https://a.com' }), null);
  assert.equal(normalizeJob({ source: 'x', title: 'Dev', company: 'a', link: 'javascript:alert(1)' }), null);
});

test('normalises a complete job', () => {
  const job = normalizeJob({
    source: 'Glints',
    title: ' Front-End Engineer (Remote) ',
    company: 'PT Xendit Indonesia',
    link: 'https://glints.com/id/opportunities/jobs/fe/1?utm_source=x',
    location: 'Remote (Indonesia)',
    postedAt: '2026-12-01T00:00:00Z',
  });
  assert.ok(job);
  assert.equal(job.title, 'Front-End Engineer (Remote)');
  assert.equal(job.link, 'https://glints.com/id/opportunities/jobs/fe/1');
  assert.equal(job.remoteScope, 'indonesia');
  assert.equal(job.workMode, 'remote');
  assert.equal(job.postedAt?.toISOString(), '2026-12-01T00:00:00.000Z');
  assert.equal(job.fingerprint, fingerprint('Xendit', 'Frontend Engineer'));
});
