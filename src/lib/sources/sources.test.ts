import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { mapRemotive } from './remotive';
import { mapRemoteOK } from './remoteok';
import { mapJobicy } from './jobicy';
import { mapWWR } from './wwr';
import { mapHimalayas } from './himalayas';
import { mapKalibrr } from './kalibrr';
import { mapDealls } from './dealls';
import { filterByProfile } from './filter';
import { runSources } from './index';
import type { RawJob, SearchProfile, SourceAdapter } from '../jobs/types';

const fixture = (name: string) => readFileSync(join(__dirname, '__fixtures__', name), 'utf8');
const json = (name: string) => JSON.parse(fixture(name));

function assertJobs(jobs: RawJob[]) {
  assert.ok(jobs.length >= 1, 'expected at least one job');
  for (const job of jobs) {
    assert.ok(job.title, 'title');
    assert.ok(job.company, 'company');
    assert.match(job.link, /^https:\/\//);
  }
}

test('Remotive feed maps to jobs', () => assertJobs(mapRemotive(json('remotive.json'))));

test('RemoteOK skips its legal notice element', () => {
  const jobs = mapRemoteOK(json('remoteok.json'));
  assertJobs(jobs);
  assert.equal(jobs.length, 3);
});

test('Jobicy decodes HTML entities in names', () => {
  const jobs = mapJobicy(json('jobicy.json'));
  assertJobs(jobs);
  assert.ok(jobs.every((j) => !j.company.includes('&#')));
});

test('remote-only boards say Remote in the location', () => {
  for (const jobs of [mapJobicy(json('jobicy.json')), mapRemotive(json('remotive.json')), mapRemoteOK(json('remoteok.json'))]) {
    assert.ok(jobs.every((j) => /^Remote/.test(j.location ?? '')), JSON.stringify(jobs.map((j) => j.location)));
  }
});

test('WWR splits "Company: Role" titles', () => {
  const jobs = mapWWR(fixture('wwr.xml'));
  assertJobs(jobs);
  assert.equal(jobs[0].company, 'Cambridge Information Group Inc');
  assert.equal(jobs[0].title, 'Front-End Developer');
  assert.equal(jobs[0].location, 'Anywhere in the World');
});

test('Himalayas maps unix dates', () => {
  const jobs = mapHimalayas(json('himalayas.json'));
  assertJobs(jobs);
  assert.ok(jobs[0].postedAt instanceof Date);
});

test('Himalayas keeps Indonesia visible in long country lists', () => {
  const countries = ['Australia', 'Brazil', 'Canada', 'Denmark', 'Estonia', 'France', 'Germany', 'Indonesia'];
  const [job] = mapHimalayas({ jobs: [{ title: 'Frontend Engineer', companyName: 'A', applicationLink: 'https://himalayas.app/x', locationRestrictions: countries }] });
  assert.match(job.location ?? '', /^Remote \(Indonesia/);
});

test('Kalibrr builds job links and marks remote work', () => {
  const jobs = mapKalibrr(json('kalibrr.json'));
  assertJobs(jobs);
  assert.match(jobs[0].link, /^https:\/\/www\.kalibrr\.com\/c\/[^/]+\/jobs\/\d+\//);
  assert.ok(jobs[0].postedAt);
  assert.match(jobs[0].location ?? '', /Remote/);
});

test('Dealls carries city and posted date', () => {
  const jobs = mapDealls(json('dealls.json'));
  assertJobs(jobs);
  assert.match(jobs[0].link, /^https:\/\/dealls\.com\/loker\/.+~.+/);
  assert.match(jobs[0].location ?? '', /Jakarta Selatan/);
  assert.ok(jobs[0].postedAt);
});

const profile: SearchProfile = {
  keywords: ['frontend', 'react'],
  locations: ['Indonesia', 'Remote'],
  excludeKeywords: ['principal'],
  level: 'junior',
  skills: [],
};

test('profile filter keeps matching titles and drops excluded ones', () => {
  const job = (title: string): RawJob => ({ source: 's', title, company: 'c', link: 'https://c.com' });
  const kept = filterByProfile([job('Front-End Developer'), job('Senior Creative Specialist'), job('Principal Frontend Engineer'), job('React Native Dev')], profile);
  assert.deepEqual(kept.map((j) => j.title), ['Front-End Developer', 'React Native Dev']);
});

test('a failing source is recorded and does not stop the others', async () => {
  const recorded: { source: string; error?: string }[] = [];
  const ingested: string[] = [];
  const adapters: SourceAdapter[] = [
    { name: 'Broken', runner: 'server', fetch: async () => { throw new Error('Cloudflare 403'); } },
    { name: 'Good', runner: 'server', fetch: async () => [{ source: 'Good', title: 'Dev', company: 'c', link: 'https://c.com' }] },
  ];
  await runSources(adapters, profile, {
    recordRun: async (source, _runner, fn) => {
      try { await fn(); recorded.push({ source }); } catch (e) { recorded.push({ source, error: (e as Error).message }); }
    },
    ingestJobs: async (source, _runner, raws) => { ingested.push(source); return { found: raws.length, inserted: raws.length, updated: 0 }; },
  });
  assert.deepEqual(recorded.map((r) => r.source).sort(), ['Broken', 'Good']);
  assert.equal(recorded.find((r) => r.source === 'Broken')?.error, 'Cloudflare 403');
  assert.deepEqual(ingested, ['Good']);
});

import { filterAts, mapAshby, mapGreenhouse, mapLever } from './ats';

test('Greenhouse board maps with company name and location', () => {
  const jobs = mapGreenhouse(json('greenhouse.json'), 'GitLab');
  assertJobs(jobs);
  assert.ok(jobs.every((j) => j.company === 'GitLab' && typeof j.location === 'string'));
});

test('Lever board maps hosted links and locations', () => {
  const jobs = mapLever(json('lever.json'), 'Palantir');
  assertJobs(jobs);
  assert.match(jobs[0].link, /^https:\/\/jobs\.lever\.co\//);
  assert.ok(jobs[0].location);
});

test('Ashby board marks remote postings', () => {
  const jobs = mapAshby(json('ashby.json'), 'Linear');
  assertJobs(jobs);
  assert.ok(jobs.some((j) => /Remote/.test(j.location ?? '')));
});

test('board filter keeps remote engineering roles and drops sales and onsite abroad', () => {
  const job = (title: string, location: string): RawJob => ({ source: 'Greenhouse', title, company: 'c', link: 'https://c.com', location });
  const kept = filterAts(
    [
      job('Account Executive', 'Remote'),
      job('Senior Frontend Engineer', 'Remote - APAC'),
      job('Frontend Engineer', 'San Francisco, CA'),
      job('React Developer', 'Jakarta, Indonesia'),
      job('Frontend Developer', ''),
      job('Frontend Engineer', 'Remote, U.S.'),
    ],
    profile,
  );
  assert.deepEqual(kept.map((j) => j.title), ['Senior Frontend Engineer', 'React Developer', 'Frontend Developer']);
});
