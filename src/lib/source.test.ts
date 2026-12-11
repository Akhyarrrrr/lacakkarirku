import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inferJobSource } from './source';

test('job sites map to the same names the collectors use', () => {
  const cases: [string, string][] = [
    ['https://dealls.com/loker/junior-software-engineer-2~ukirama', 'Dealls'],
    ['https://www.kalibrr.com/c/x/jobs/275817/qa', 'Kalibrr'],
    ['https://id.jobstreet.com/id/job/88123', 'JobStreet'],
    ['https://www.jobstreet.co.id/job/1', 'JobStreet'],
    ['https://id.indeed.com/viewjob?jk=abc', 'Indeed'],
    ['https://www.kitalulus.com/lowongan/detail/1', 'KitaLulus'],
    ['https://id.linkedin.com/jobs/view/123', 'LinkedIn'],
    ['https://glints.com/id/opportunities/jobs/x/1', 'Glints'],
    ['https://himalayas.app/companies/a/jobs/b', 'Himalayas'],
    ['https://boards.greenhouse.io/acme/jobs/1', 'Greenhouse'],
    ['https://jobs.lever.co/acme/1', 'Lever'],
    ['https://jobs.ashbyhq.com/acme/1', 'Ashby'],
  ];
  for (const [url, name] of cases) assert.equal(inferJobSource(url), name, url);
});

test('unknown sites keep their host name', () => {
  assert.equal(inferJobSource('https://careers.acme.co.id/jobs/1'), 'careers.acme.co.id');
});
