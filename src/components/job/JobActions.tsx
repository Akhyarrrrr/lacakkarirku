'use client';

import { ArrowUpRight, Bookmark, Check } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

type Props = {
  jobId: string;
  link: string;
  application: { id: string; status: string; careerOpsAt: string | null } | null;
  cvs: { id: string; name: string; isDefault: boolean }[];
  hasAiBrief: boolean;
};

async function post(url: string, body?: unknown) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  }).catch(() => null);
  const data = res ? await res.json().catch(() => ({})) : {};
  return { ok: Boolean(res?.ok), status: res?.status ?? 0, data };
}

export function JobActions({ jobId, link, application, cvs, hasAiBrief }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [applying, setApplying] = useState(false);
  const status = application?.status ?? null;

  async function run(name: string, fn: () => Promise<void>) {
    setBusy(name);
    setMessage('');
    await fn();
    setBusy(null);
  }

  const save = () =>
    run('save', async () => {
      const r = await post('/api/applications', { jobId, status: 'Saved' });
      if (!r.ok) return setMessage(r.data.error || 'Could not save. Try again.');
      router.refresh();
    });

  const recordApplied = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cvId = new FormData(e.currentTarget).get('cv');
    run('apply', async () => {
      const r = await post('/api/applications', { jobId, status: 'Applied', cvId: cvId || undefined });
      if (!r.ok) return setMessage(r.data.error || 'Could not record it. Try again.');
      router.push(`/dashboard/applications/${r.data.application.id}`);
    });
  };

  const careerOps = () =>
    run('career-ops', async () => {
      const r = await post('/api/applications', { jobId, careerOps: true });
      if (!r.ok) return setMessage(r.data.error || 'Could not send it. Try again.');
      setMessage('Sent. The evaluation comes back here after the next collector run on your laptop.');
      router.refresh();
    });

  const brief = () =>
    run('brief', async () => {
      const r = await post(`/api/jobs/${jobId}/brief`);
      if (!r.ok) return setMessage(r.data.error || 'The AI brief failed. Try again later.');
      router.refresh();
    });

  const skip = () =>
    run('skip', async () => {
      const r = await post('/api/triage', { jobId, decision: 'skip' });
      if (!r.ok) return setMessage(r.data.error || 'Could not skip. Try again.');
      router.push('/dashboard');
    });

  return (
    <div className="mt-6">
      <div className="grid grid-cols-2 gap-2">
        <a className="btn btn-lg" href={link} target="_blank" rel="noopener noreferrer">
          Open posting <ArrowUpRight size={18} aria-hidden />
        </a>
        {status ? (
          <Link className="btn btn-lg" href={`/dashboard/applications/${application!.id}`}>
            <Check size={18} strokeWidth={3} className="text-tick" aria-hidden /> {status}
          </Link>
        ) : (
          <button className="btn btn-lg btn-pen" onClick={save} disabled={!!busy}>
            <Bookmark size={18} strokeWidth={2.6} aria-hidden /> {busy === 'save' ? 'Saving…' : 'Save'}
          </button>
        )}
      </div>

      {(!status || status === 'Saved') &&
        (applying ? (
          <form onSubmit={recordApplied} className="mt-3 rounded-[var(--radius-control)] border border-rule bg-paper-raised p-4">
            <fieldset>
              <legend className="font-semibold">Which CV did you send?</legend>
              {cvs.length ? (
                <div className="mt-2 flex flex-col gap-1">
                  {cvs.map((cv) => (
                    <label key={cv.id} className="flex min-h-11 items-center gap-3">
                      <input type="radio" name="cv" value={cv.id} defaultChecked={cv.isDefault || cvs.length === 1} className="size-5 accent-[var(--pen)]" />
                      {cv.name}
                    </label>
                  ))}
                </div>
              ) : (
                <p className="meta mt-1">
                  No CV on file yet. You can still record it, or <Link className="underline" href="/dashboard/cv">add a CV</Link> first.
                </p>
              )}
            </fieldset>
            <div className="mt-3 flex gap-2">
              <button className="btn btn-pen" disabled={!!busy}>{busy === 'apply' ? 'Recording…' : 'Record application'}</button>
              <button type="button" className="btn btn-quiet" onClick={() => setApplying(false)}>Cancel</button>
            </div>
          </form>
        ) : (
          <button className="btn btn-lg mt-2 w-full" onClick={() => setApplying(true)}>I applied</button>
        ))}

      <div className="mt-2 flex flex-wrap gap-2">
        {application?.careerOpsAt ? (
          <p className="meta flex min-h-11 items-center">Sent to career-ops · waiting for the evaluation</p>
        ) : (
          <button className="btn btn-quiet" onClick={careerOps} disabled={!!busy}>{busy === 'career-ops' ? 'Sending…' : 'Send to career-ops'}</button>
        )}
        {!hasAiBrief && (
          <button className="btn btn-quiet" onClick={brief} disabled={!!busy}>{busy === 'brief' ? 'Reading the posting…' : 'Get AI brief'}</button>
        )}
        {!status && (
          <button className="btn btn-quiet" onClick={skip} disabled={!!busy}>Not for me</button>
        )}
      </div>
      <p role="status" aria-live="polite" className="meta mt-2 min-h-5">{message}</p>
    </div>
  );
}
