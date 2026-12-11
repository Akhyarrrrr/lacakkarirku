'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { sharedUrl } from '@/lib/shared-url';

type Draft = { link: string; title: string; company: string; location: string; description: string; postedAt: string };
type Preview = { draft: Draft | null; note: string };

async function preview(link: string): Promise<Preview> {
  const res = await fetch(`/api/jobs/preview?url=${encodeURIComponent(link)}`).catch(() => null);
  const data = res ? await res.json().catch(() => ({})) : {};
  if (!res?.ok) return { draft: null, note: data.error || 'Could not open that link. Check your connection and try again.' };
  const j = data.job ?? {};
  return {
    draft: {
      link: j.link ?? link,
      title: j.title ?? '',
      company: j.company ?? '',
      location: j.location ?? '',
      description: j.description ?? '',
      postedAt: j.postedAt ? String(j.postedAt) : '',
    },
    note: data.found
      ? `Read from ${j.source}. Check the details, then save.`
      : 'This page did not describe the job in a way we can read. Fill in the title and company yourself.',
  };
}

const noSubscribe = () => () => {};

export default function AddFromLink() {
  const router = useRouter();
  // The Shortcut's link arrives in the address bar; read it as the browser has it, not as Next parses it.
  const shared = sharedUrl(useSyncExternalStore(noSubscribe, () => window.location.search, () => ''));
  const [typed, setTyped] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const [result, setResult] = useState<Preview | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!shared) return;
    let live = true;
    preview(shared).then((r) => {
      if (!live) return;
      setResult(r);
      setDraft(r.draft);
    });
    return () => {
      live = false;
    };
  }, [shared]);

  async function readTyped(e: React.FormEvent) {
    e.preventDefault();
    const link = sharedUrl(`?url=${typed ?? shared}`);
    if (!link) return setResult({ draft: null, note: 'Paste a full link that starts with https://' });
    setReading(true);
    const r = await preview(link);
    setReading(false);
    setResult(r);
    setDraft(r.draft);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    setSaving(true);
    setError('');
    const res = await fetch('/api/jobs/manual', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(draft),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    if (!res?.ok) {
      setSaving(false);
      return setError(data.error || 'Could not save. Check your connection and try again.');
    }
    router.push(`/dashboard/jobs/${data.jobId}`);
  }

  const waitingForShared = Boolean(shared) && typed === null && !result;

  if (!draft) {
    return (
      <form className="mt-5" onSubmit={readTyped}>
        <label htmlFor="link" className="label">Job link</label>
        <div className="flex gap-2">
          <input id="link" type="text" inputMode="url" autoCapitalize="off" autoCorrect="off" spellCheck={false} required className="field" placeholder="https://…" value={typed ?? shared} onChange={(e) => setTyped(e.target.value)} />
          <button className="btn btn-pen shrink-0" disabled={reading || waitingForShared}>{reading || waitingForShared ? 'Reading…' : 'Read'}</button>
        </div>
        <p role="status" aria-live="polite" className="meta mt-2">
          {reading || waitingForShared ? 'Opening the page and reading the job…' : result?.note}
        </p>
      </form>
    );
  }

  const field = (k: keyof Draft) => ({ value: draft[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setDraft({ ...draft, [k]: e.target.value }) });
  return (
    <form onSubmit={save} className="mt-5 flex flex-col gap-4">
      <p role="status" aria-live="polite" className="meta">{error || result?.note}</p>
      <label className="block">
        <span className="label">Title</span>
        <input required maxLength={300} className="field" {...field('title')} />
      </label>
      <label className="block">
        <span className="label">Company</span>
        <input maxLength={300} className="field" {...field('company')} />
      </label>
      <label className="block">
        <span className="label">Location</span>
        <input maxLength={300} className="field" placeholder="e.g. Remote, Indonesia" {...field('location')} />
      </label>
      <label className="block">
        <span className="label">Description</span>
        <textarea rows={6} className="field" {...field('description')} />
      </label>
      <p className="meta truncate">From {draft.link}</p>
      <div className="flex gap-2">
        <button className="btn btn-pen btn-lg" disabled={saving}>{saving ? 'Saving…' : 'Save job'}</button>
        <button
          type="button"
          className="btn btn-quiet btn-lg"
          onClick={() => {
            setDraft(null);
            setResult(null);
            setTyped('');
          }}
        >
          Another link
        </button>
      </div>
    </form>
  );
}
