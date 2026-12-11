// The two file formats career-ops uses: its URL inbox (data/pipeline.md) and evaluation reports (reports/*.md).

export type PipelineJob = { link: string; company: string; title: string };

// Job titles and company names come from strangers' postings: one line, no column separators.
const field = (value: string) => value.replace(/\|/g, '/').replace(/\s+/g, ' ').trim();

export function pipelineLines(jobs: PipelineJob[]): string[] {
  return jobs.map((j) => `- [ ] ${j.link.trim()} | ${field(j.company)} | ${field(j.title)}`);
}

/** Adds jobs under "## Pending" unless their link is already anywhere in the inbox. */
export function addPending(inbox: string, jobs: PipelineJob[]): { text: string; added: number } {
  let text = inbox.trim() ? inbox : '## Pending\n\n## Processed\n';
  const fresh = jobs.filter((j) => !text.includes(j.link.trim()));
  if (!fresh.length) return { text, added: 0 };
  if (!/^## Pending\s*$/m.test(text)) text = `## Pending\n\n${text}`;
  const lines = text.split('\n');
  const start = lines.findIndex((l) => /^## Pending\s*$/.test(l));
  let end = start + 1;
  while (end < lines.length && lines[end].startsWith('- [')) end++;
  lines.splice(end, 0, ...pipelineLines(fresh));
  return { text: lines.join('\n'), added: fresh.length };
}

export type Report = { url: string | null; score: number | null; summary: string };

export function parseReport(md: string): Report | null {
  const url = md.match(/^\*\*URL:\*\*\s*(\S+)/m)?.[1] ?? null;
  const scoreText = md.match(/^\*\*Score:\*\*\s*([\d.]+)\s*\/\s*5/m)?.[1];
  if (!url && !scoreText) return null;
  const head = md.split(/^---\s*$/m)[0];
  const decision = head
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .find((p) => p && !p.startsWith('#') && !/^\*\*[^*]+:\*\*/.test(p));
  return {
    url: url && /^https?:\/\//.test(url) ? url : null,
    score: scoreText ? Number(scoreText) : null,
    summary: (decision ?? '').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim(),
  };
}
