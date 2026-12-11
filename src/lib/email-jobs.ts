import { GROQ_MODEL, getGroqClient } from './ai';
import { stripHtml } from './html';
import { decodeEntities } from './sources/text';
import type { RawJob } from './jobs/types';
import { anchorUrls, canonicalJobUrl, keepKnownLinks, sourceFromSender } from './email-jobs-parse';

export { anchorUrls, keepKnownLinks, sourceFromSender } from './email-jobs-parse';

export type AlertEmail = { from: string; subject: string; html: string };

/** The email as plain text with each link replaced by its number in `anchors`, so the model can point at links without copying them. */
function numberedText(html: string, anchors: string[]) {
  const withRefs = html.replace(/<a\b[^>]*\bhref\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (_, href: string, inner: string) => {
    const index = anchors.indexOf(canonicalJobUrl(href) ?? '');
    return index < 0 ? inner : `${inner} [${index}]`;
  });
  return decodeEntities(stripHtml(withRefs)).replace(/\s+/g, ' ').slice(0, 12_000);
}

/** Jobs listed in a job-alert email. Links always come from the email itself, never from the model. */
export async function extractJobsFromEmail(email: AlertEmail): Promise<RawJob[]> {
  const anchors = anchorUrls(email.html);
  if (!anchors.length) return [];
  const source = sourceFromSender(email.from);
  const completion = await getGroqClient().chat.completions.create({
    model: GROQ_MODEL,
    response_format: { type: 'json_object' },
    temperature: 0,
    messages: [
      {
        role: 'system',
        content:
          'You read one job-alert email and list the job postings in it. Answer in JSON only: {"jobs":[{"title":"","company":"","location":"","link":0}]}. "link" is the number in square brackets after the job\'s own link. Skip search pages, settings, unsubscribe and ads. Never invent a job, company or number.',
      },
      { role: 'user', content: `FROM: ${email.from}\nSUBJECT: ${email.subject}\n\n${numberedText(email.html, anchors)}` },
    ],
  });
  let data: { jobs?: unknown };
  try {
    data = JSON.parse(completion.choices[0]?.message?.content ?? '{}');
  } catch {
    return [];
  }
  const jobs: RawJob[] = (Array.isArray(data.jobs) ? data.jobs : []).flatMap((item) => {
    const j = item as Record<string, unknown>;
    const link = typeof j.link === 'number' ? anchors[j.link] : undefined;
    const title = typeof j.title === 'string' ? j.title.trim() : '';
    const company = typeof j.company === 'string' ? j.company.trim() : '';
    if (!link || !title || !company) return [];
    return [{ source, title, company, link, location: typeof j.location === 'string' ? j.location.trim() || undefined : undefined }];
  });
  return keepKnownLinks(jobs, anchors);
}
