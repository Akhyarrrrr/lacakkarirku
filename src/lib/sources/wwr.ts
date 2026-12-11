import * as cheerio from 'cheerio';
import type { RawJob, SourceAdapter } from '../jobs/types';
import { filterByProfile } from './filter';
import { getText } from './http';
import { plain } from './text';

export function mapWWR(xml: string): RawJob[] {
  const $ = cheerio.load(xml, { xmlMode: true });
  return $('item')
    .toArray()
    .map((el) => {
      const item = $(el);
      const full = item.find('title').first().text().trim();
      const split = full.indexOf(': ');
      return {
        source: 'WeWorkRemotely',
        company: split > 0 ? full.slice(0, split) : 'Unknown company',
        title: split > 0 ? full.slice(split + 2) : full,
        link: item.find('guid').first().text().trim() || item.find('link').first().text().trim(),
        location: item.find('region').first().text().trim() || 'Remote',
        description: plain(item.find('description').first().text()),
        postedAt: item.find('pubDate').first().text().trim() || null,
        jobType: item.find('type').first().text().trim(),
      };
    });
}

const FEEDS = ['remote-full-stack-programming-jobs', 'remote-front-end-programming-jobs'];

export const wwrSource: SourceAdapter = {
  name: 'WeWorkRemotely',
  runner: 'server',
  fetch: async (profile) => {
    const jobs: RawJob[] = [];
    for (const feed of FEEDS) {
      jobs.push(...mapWWR(await getText(`https://weworkremotely.com/categories/${feed}.rss`, 'application/rss+xml, application/xml')));
    }
    return filterByProfile(jobs, profile);
  },
};
