import * as cheerio from 'cheerio';
import type { RawJob, SourceAdapter } from '../src/lib/jobs/types';
import { getText, sleep } from '../src/lib/sources/http';

export function mapLinkedInGuest(html: string): RawJob[] {
  const $ = cheerio.load(html);
  return $('li')
    .toArray()
    .map((el) => {
      const card = $(el);
      const href = card.find('a.base-card__full-link').attr('href') || '';
      return {
        source: 'LinkedIn',
        title: card.find('h3.base-search-card__title').text().trim(),
        company: card.find('h4.base-search-card__subtitle').text().trim(),
        location: card.find('.job-search-card__location').text().trim(),
        link: href.split('?')[0],
        postedAt: card.find('time').attr('datetime') || null,
        externalId: href.match(/-(\d+)(?:\?|$)/)?.[1],
      };
    })
    .filter((job) => job.title && job.link);
}

const LOCATIONS = ['Indonesia', 'Worldwide'];

export const linkedinSource: SourceAdapter = {
  name: 'LinkedIn',
  runner: 'laptop',
  fetch: async (profile) => {
    const jobs: RawJob[] = [];
    const errors: string[] = [];
    for (const keyword of profile.keywords.slice(0, 6)) {
      for (const location of LOCATIONS) {
        for (const start of [0, 25]) {
          const url = `https://www.linkedin.com/jobs-guest/jobs/api/seeMoreJobPostings/search?keywords=${encodeURIComponent(keyword)}&location=${encodeURIComponent(location)}&f_TPR=r86400&start=${start}`;
          try {
            const page = mapLinkedInGuest(await getText(url, 'text/html'));
            jobs.push(...page);
            if (page.length < 10) break;
          } catch (e) {
            errors.push(e instanceof Error ? e.message : String(e));
            break;
          } finally {
            await sleep(1500);
          }
        }
      }
    }
    if (!jobs.length && errors.length) throw new Error(errors[0]);
    return jobs;
  },
};
