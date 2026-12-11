'use client';

import { FileUp } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function CVUploadForm({ first, readOnly }: { first: boolean; readOnly: boolean }) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [state, setState] = useState<'idle' | 'reading' | 'done' | 'error'>('idle');
  const [error, setError] = useState('');

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!file) return;
    const form = new FormData(e.currentTarget);
    form.set('file', file);
    form.set('makeDefault', String(first || form.get('makeDefault') === 'on'));
    setState('reading');
    const res = await fetch('/api/cv/upload', { method: 'POST', body: form }).catch(() => null);
    if (!res?.ok) {
      const data = res ? await res.json().catch(() => ({})) : {};
      setError(data.error || 'Upload failed. Check your connection and try again.');
      return setState('error');
    }
    setState('done');
    setFile(null);
    (e.target as HTMLFormElement).reset();
    router.refresh();
  }

  if (readOnly) return <p className="meta">CV upload is off in the demo.</p>;

  return (
    <form onSubmit={submit} className="box flex flex-col gap-4 p-4">
      <label className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-2 rounded-[var(--radius-control)] border-2 border-dashed border-rule p-4 text-center hover:bg-paper-sunk">
        <FileUp size={24} aria-hidden />
        <span className="font-semibold">{file ? file.name : 'Choose a PDF'}</span>
        <span className="meta">Up to 5 MB. Text PDFs only, not scans.</span>
        <input type="file" accept="application/pdf,.pdf" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      </label>
      <label className="block">
        <span className="label">Name</span>
        <input name="name" required maxLength={80} defaultValue={first ? 'Main CV' : ''} placeholder="e.g. Frontend CV" className="field" />
      </label>
      <label className="block">
        <span className="label">Target role (optional)</span>
        <input name="targetRole" maxLength={120} placeholder="e.g. Frontend Engineer" className="field" />
      </label>
      {!first && (
        <label className="flex min-h-11 items-center gap-3">
          <input type="checkbox" name="makeDefault" className="size-5 accent-[var(--pen)]" /> Use as my default CV
        </label>
      )}
      <button className="btn btn-pen self-start" disabled={!file || state === 'reading'}>
        {state === 'reading' ? 'Reading your CV…' : 'Upload and read'}
      </button>
      <p role="status" aria-live="polite" className="meta">
        {state === 'reading' && 'Reading the PDF and pulling out skills. This takes up to a minute.'}
        {state === 'done' && 'Done. Your jobs will be scored against it.'}
        {state === 'error' && error}
      </p>
    </form>
  );
}
