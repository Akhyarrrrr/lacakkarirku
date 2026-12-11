import { detectRemoteScope } from '../jobs/normalize';
import type { RawJob, SearchProfile, SourceAdapter } from '../jobs/types';
import boards from './boards.json';
import { filterByProfile } from './filter';
import { getJson } from './http';
import { arr, obj, plain, str } from './text';

export function mapGreenhouse(payload: unknown, company: string): RawJob[] {
  return arr(obj(payload).jobs).map((j) => ({
    source: 'Greenhouse',
    title: str(j.title),
    company: str(j.company_name) || company,
    link: str(j.absolute_url),
    location: str(obj(j.location).name),
    description: plain(j.content),
    postedAt: str(j.first_published) || str(j.updated_at) || null,
    externalId: String(j.id ?? ''),
  }));
}

export function mapLever(payload: unknown, company: string): RawJob[] {
  return arr(payload).map((j) => {
    const categories = obj(j.categories);
    const location = str(categories.location);
    const remote = str(j.workplaceType) === 'remote';
    return {
      source: 'Lever',
      title: str(j.text),
      company,
      link: str(j.hostedUrl),
      location: remote && !/remote/i.test(location) ? `Remote (${location})` : location,
      description: plain(j.descriptionPlain),
      postedAt: typeof j.createdAt === 'number' ? new Date(j.createdAt) : null,
      jobType: str(categories.commitment),
      externalId: str(j.id),
    };
  });
}

export function mapAshby(payload: unknown, company: string): RawJob[] {
  return arr(obj(payload).jobs)
    .filter((j) => j.isListed !== false)
    .map((j) => {
      const location = str(j.location);
      return {
        source: 'Ashby',
        title: str(j.title),
        company,
        link: str(j.jobUrl),
        location: j.isRemote && !/remote/i.test(location) ? `Remote (${location})` : location,
        description: plain(j.descriptionPlain),
        postedAt: str(j.publishedAt) || null,
        jobType: str(j.employmentType),
        externalId: str(j.id),
      };
    });
}

const OPEN_LOCATION = /remote|anywhere|worldwide|global|indonesia|jakarta|bandung|surabaya|yogyakarta|bali|apac|asia|southeast/i;

export function filterAts(jobs: RawJob[], profile: SearchProfile): RawJob[] {
  return filterByProfile(jobs, profile).filter((job) => {
    const location = job.location?.trim() ?? '';
    return !location || (OPEN_LOCATION.test(location) && detectRemoteScope(location) !== 'restricted');
  });
}

const name = (slug: string) => slug.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

type Board = { url: string; map: (payload: unknown) => RawJob[] };

function allBoards(): Board[] {
  return [
    ...boards.greenhouse.map((slug) => ({
      url: `https://boards-api.greenhouse.io/v1/boards/${slug}/jobs?content=true`,
      map: (p: unknown) => mapGreenhouse(p, name(slug)),
    })),
    ...boards.lever.map((slug) => ({
      url: `https://api.lever.co/v0/postings/${slug}?mode=json`,
      map: (p: unknown) => mapLever(p, name(slug)),
    })),
    ...boards.ashby.map((slug) => ({
      url: `https://api.ashbyhq.com/posting-api/job-board/${slug}`,
      map: (p: unknown) => mapAshby(p, name(slug)),
    })),
  ];
}

export const atsSource: SourceAdapter = {
  name: 'Company boards',
  runner: 'server',
  fetch: async (profile) => {
    const queue = allBoards();
    const jobs: RawJob[] = [];
    let failures = 0;
    const worker = async () => {
      for (let board = queue.shift(); board; board = queue.shift()) {
        try {
          jobs.push(...filterAts(board.map(await getJson(board.url)), profile));
        } catch {
          failures++;
        }
      }
    };
    await Promise.all(Array.from({ length: 6 }, worker));
    if (!jobs.length && failures) throw new Error(`${failures} boards failed`);
    return jobs;
  },
};
