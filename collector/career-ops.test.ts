import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { addPending, parseReport, pipelineLines } from './career-ops-format';

const report = readFileSync(join(__dirname, '__fixtures__', 'career-ops-report.md'), 'utf8');

test('parseReport reads url, score and the decision line', () => {
  const r = parseReport(report);
  assert.equal(r?.url, 'https://www.linkedin.com/jobs/view/4471234567');
  assert.equal(r?.score, 4.2);
  assert.equal(r?.summary, 'Apply. React and Next.js work the CV already shows, Jakarta hybrid fits, and nothing in the posting is a hard stop.');
});

test('parseReport: a file that is not a report gives null', () => {
  assert.equal(parseReport('# Notes\n\nnothing here'), null);
});

test('pipelineLines use career-ops inbox format and keep fields single-line', () => {
  assert.deepEqual(pipelineLines([{ link: 'https://boards.greenhouse.io/company/jobs/456', company: 'Company Inc', title: 'Senior PM' }]), [
    '- [ ] https://boards.greenhouse.io/company/jobs/456 | Company Inc | Senior PM',
  ]);
  assert.deepEqual(pipelineLines([{ link: 'https://a.com/1', company: 'A | B\nC', title: 'Dev' }]), ['- [ ] https://a.com/1 | A / B C | Dev']);
});

test('addPending appends under ## Pending, skips links already in the file, and creates the file shape when empty', () => {
  const existing = '## Pending\n- [ ] https://a.com/1 | A | Dev\n\n## Processed\n- [x] #1 | https://b.com/2 | B | QA | 3.1/5 | PDF ❌\n';
  const { text, added } = addPending(existing, [
    { link: 'https://a.com/1', company: 'A', title: 'Dev' },
    { link: 'https://b.com/2', company: 'B', title: 'QA' },
    { link: 'https://c.com/3', company: 'C', title: 'FE' },
  ]);
  assert.equal(added, 1);
  assert.equal(text, '## Pending\n- [ ] https://a.com/1 | A | Dev\n- [ ] https://c.com/3 | C | FE\n\n## Processed\n- [x] #1 | https://b.com/2 | B | QA | 3.1/5 | PDF ❌\n');
  assert.equal(addPending('', [{ link: 'https://c.com/3', company: 'C', title: 'FE' }]).text, '## Pending\n- [ ] https://c.com/3 | C | FE\n\n## Processed\n');
});
