import type { RawJob, SourceAdapter } from '../src/lib/jobs/types';
import { arr, obj, str } from '../src/lib/sources/text';
import { agentReach } from './agent-reach';

export function mapRedditSearch(json: unknown): RawJob[] {
  return arr(obj(json).items)
    .filter((item) => /hiring/i.test(str(item.title)))
    .map((item) => {
      const full = str(item.title);
      const subreddit = full.match(/:\s*(r\/\w+)\s*$/)?.[1] || 'Reddit';
      const title = full
        .replace(/:\s*r\/\w+\s*$/, '')
        .replace(/\[(hiring|remote|full[- ]time|part[- ]time|contract)\]\s*/gi, '')
        .replace(/^hiring:?\s*/i, '')
        .trim();
      return {
        source: 'Reddit',
        title,
        company: subreddit,
        link: str(item.url),
        location: /remote/i.test(full) ? `Remote${/worldwide|anywhere/i.test(full) ? ' - Worldwide' : ''}` : '',
        description: str(item.text).slice(0, 4000),
        postedAt: str(item.published_at) || null,
      };
    });
}

export const redditSource: SourceAdapter = {
  name: 'Reddit',
  runner: 'laptop',
  fetch: async (profile) => {
    const jobs: RawJob[] = [];
    for (const keyword of profile.keywords.slice(0, 3)) {
      jobs.push(...mapRedditSearch(await agentReach(['reddit', 'search', `${keyword} hiring remote`, '--limit', '20'])));
    }
    return jobs;
  },
};
