'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { sharedUrl } from '@/lib/shared-url';

type Draft = { link: string; title: string; company: string; location: string; description: string; postedAt: string };
const EMPTY: Draft = { link: '', title: '', company: '', location: '', description: '', postedAt: '' };

export default function AddFromLink() {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [phase, setPhase] = useState<'link' | 'reading' | 'edit' | 'saving'>('link');
  const [note, setNote] = useState('');

  async function read(link: string) {
    setPhase('reading');
    setNote('');
    const res = await fetch(`/api/jobs/preview?url=${encodeURIComponent(link)}`).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    if (!res?.ok) {
      setNote(data.error || 'Could not open that link. Check your connection and try again.');
      return setPhase('link');
    }
    const j = data.job ?? {};
    setDraft({
      link: j.link ?? link,
      title: j.title ?? '',
      company: j.company ?? '',
      location: j.location ?? '',
      description: j.description ?? '',
      postedAt: j.postedAt ? String(j.postedAt) : '',
    });
    setNote(data.found ? `Read from ${j.source}. Check the details, then save.` : 'This page did not describe the job in a way we can read. Fill in the title and company yourself.');
    setPhase('edit');
  }

  useEffect(() => {
    const link = sharedUrl(window.location.search);
    if (link) {
      setDraft((d) => ({ ...d, link }));
      read(link);
    }
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setPhase('saving');
    const res = await fetch('/api/jobs/manual', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(draft),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    if (!res?.ok) {
      setNote(data.error || 'Could not save. Check your connection and try again.');
      return setPhase('edit');
    }
    router.push(`/dashboard/jobs/${data.jobId}`);
  }

  const field = (k: keyof Draft) => ({ value: draft[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setDraft({ ...draft, [k]: e.target.value }) });

  if (phase === 'link' || phase === 'reading') {
    return (
      <form
        className="mt-5"
        onSubmit={(e) => {
          e.preventDefault();
          const link = sharedUrl(`?url=${draft.link}`) || draft.link.trim();
          if (link) read(link);
        }}
      >
        <label htmlFor="link" className="label">Job link</label>
        <div className="flex gap-2">
          <input id="link" type="url" inputMode="url" required className="field" placeholder="https://…" {...field('link')} />
          <button className="btn btn-pen shrink-0" disabled={phase === 'reading'}>{phase === 'reading' ? 'Reading…' : 'Read'}</button>
        </div>
        <p role="status" aria-live="polite" className="meta mt-2">{phase === 'reading' ? 'Opening the page and reading the job…' : note}</p>
      </form>
    );
  }

  return (
    <form onSubmit={save} className="mt-5 flex flex-col gap-4">
      <p role="status" aria-live="polite" className="meta">{note}</p>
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
        <button className="btn btn-pen btn-lg" disabled={phase === 'saving'}>{phase === 'saving' ? 'Saving…' : 'Save job'}</button>
        <button type="button" className="btn btn-quiet btn-lg" onClick={() => { setDraft(EMPTY); setNote(''); setPhase('link'); }}>Another link</button>
      </div>
    </form>
  );
}
