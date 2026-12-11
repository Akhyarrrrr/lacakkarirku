// Finds employer job boards (Greenhouse, Lever, Ashby) for remote-friendly and Indonesian tech companies
// and writes them to src/lib/sources/boards.json. Read-only against the web; run by hand now and then.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { curlText } from './curl';

export type Ats = 'greenhouse' | 'lever' | 'ashby';
export type Board = { ats: Ats; slug: string };

const PATTERNS: [Ats, RegExp][] = [
  ['greenhouse', /(?:job-)?boards(?:-api)?\.greenhouse\.io\/(?:embed\/job_board\?for=|v1\/boards\/)?([a-z0-9_-]+)/i],
  ['lever', /jobs\.lever\.co\/([a-z0-9_-]+)/i],
  ['ashby', /jobs\.ashbyhq\.com\/([a-z0-9_.-]+)/i],
];
const NOT_SLUGS = new Set(['embed', 'v1', 'jobs', 'api', 'js', 'css']);

export function boardFromHtml(html: string): Board | null {
  for (const [ats, pattern] of PATTERNS) {
    const slug = html.match(pattern)?.[1];
    if (slug && !NOT_SLUGS.has(slug.toLowerCase())) return { ats, slug: slug.toLowerCase() };
  }
  return null;
}

const API: Record<Ats, (slug: string) => string> = {
  greenhouse: (s) => `https://boards-api.greenhouse.io/v1/boards/${s}/jobs`,
  lever: (s) => `https://api.lever.co/v0/postings/${s}?mode=json&limit=1`,
  ashby: (s) => `https://api.ashbyhq.com/posting-api/job-board/${s}`,
};

async function boardIsLive(board: Board) {
  try {
    const res = await fetch(API[board.ats](board.slug), { signal: AbortSignal.timeout(10_000) });
    return res.ok;
  } catch {
    return false;
  }
}

type Candidate = { careersUrl?: string; slugs: string[] };

function remoteInTech(): Candidate[] {
  const dir = mkdtempSync(join(tmpdir(), 'remoteintech-'));
  execFileSync('git', ['clone', '--depth', '1', '--quiet', 'https://github.com/remoteintech/remote-jobs', dir]);
  const companies = join(dir, 'src', 'companies');
  return readdirSync(companies)
    .filter((f) => f.endsWith('.md'))
    .map((f) => ({ file: f, text: readFileSync(join(companies, f), 'utf8') }))
    .filter(({ text }) => /^region:\s*(worldwide|asia-pacific)\s*$/im.test(text))
    .map(({ file, text }) => ({
      careersUrl: text.match(/^careers_url:\s*['"]?(https?:\/\/[^'"\s]+)/im)?.[1],
      slugs: [file.replace(/\.md$/, '').toLowerCase()],
    }));
}

function indonesian(): Candidate[] {
  return readFileSync(join(__dirname, 'indonesia-companies.txt'), 'utf8')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'))
    .map((url) => {
      const host = new URL(url).hostname.replace(/^(www|careers|jobs|career|karir)\./, '');
      return { careersUrl: url, slugs: [host.split('.')[0]] };
    });
}

function careerOps(): Candidate[] {
  const file = process.env.CAREER_OPS_DIR && join(process.env.CAREER_OPS_DIR, 'portals.yml');
  if (!file || !existsSync(file)) return [];
  const text = readFileSync(file, 'utf8');
  return [...text.matchAll(/https?:\/\/[^\s'"]+/g)].map((m) => ({ careersUrl: m[0], slugs: [] }));
}

async function discover(candidate: Candidate): Promise<Board[]> {
  const found: Board[] = [];
  const direct = candidate.careersUrl && boardFromHtml(candidate.careersUrl);
  if (direct) found.push(direct);
  else if (candidate.careersUrl) {
    try {
      const board = boardFromHtml(await curlText(candidate.careersUrl));
      if (board) found.push(board);
    } catch {
      // careers page down or blocked: fall back to slug guesses
    }
  }
  if (!found.length) {
    for (const slug of candidate.slugs) for (const ats of ['greenhouse', 'lever', 'ashby'] as Ats[]) found.push({ ats, slug });
  }
  const live: Board[] = [];
  for (const board of found) if (await boardIsLive(board)) live.push(board);
  return live;
}

async function main() {
  const candidates = [...remoteInTech(), ...indonesian(), ...careerOps()];
  console.log(`checking ${candidates.length} companies`);
  const boards = new Map<string, Board>();
  const queue = [...candidates];
  let done = 0;
  const worker = async () => {
    for (let c = queue.shift(); c; c = queue.shift()) {
      for (const board of await discover(c)) boards.set(`${board.ats}:${board.slug}`, board);
      if (++done % 50 === 0) console.log(`${done}/${candidates.length}, ${boards.size} boards`);
    }
  };
  await Promise.all(Array.from({ length: 8 }, worker));
  const out: Record<Ats, string[]> = { greenhouse: [], lever: [], ashby: [] };
  for (const board of boards.values()) out[board.ats].push(board.slug);
  for (const ats of Object.keys(out) as Ats[]) out[ats] = [...new Set(out[ats])].sort();
  writeFileSync(join(__dirname, '..', 'src', 'lib', 'sources', 'boards.json'), `${JSON.stringify(out, null, 2)}\n`);
  console.log(`boards: greenhouse ${out.greenhouse.length}, lever ${out.lever.length}, ashby ${out.ashby.length}`);
}

if (require.main === module) main().catch((e) => {
  console.error(e);
  process.exit(1);
});
