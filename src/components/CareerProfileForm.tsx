'use client';

import { X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

type Profile = { keywords: string[]; skills: string[]; locations: string[]; excludeKeywords: string[]; targetLevel: string | null };

function ChipInput({ id, label, hint, values, onChange, placeholder }: { id: string; label: string; hint: string; values: string[]; onChange: (v: string[]) => void; placeholder: string }) {
  const [draft, setDraft] = useState('');
  const add = () => {
    const parts = draft.split(',').map((s) => s.trim()).filter(Boolean);
    if (parts.length) onChange([...new Set([...values, ...parts])].slice(0, 30));
    setDraft('');
  };
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <p id={`${id}-hint`} className="meta -mt-1 mb-2">{hint}</p>
      {values.length > 0 && (
        <ul className="mb-2 flex flex-wrap gap-2">
          {values.map((v) => (
            <li key={v} className="chip pr-1">
              {v}
              <button type="button" className="grid size-7 place-items-center rounded-full hover:bg-paper-sunk" aria-label={`Remove ${v}`} onClick={() => onChange(values.filter((x) => x !== v))}>
                <X size={14} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <input
          id={id}
          aria-describedby={`${id}-hint`}
          className="field"
          value={draft}
          placeholder={placeholder}
          enterKeyHint="done"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') {
              e.preventDefault();
              add();
            }
          }}
          onBlur={add}
        />
        <button type="button" className="btn shrink-0" onClick={add}>Add</button>
      </div>
    </div>
  );
}

const LEVELS = [['junior', 'Junior'], ['mid', 'Mid'], ['senior', 'Senior']] as const;

export default function CareerProfileForm({ initial, readOnly }: { initial: Profile; readOnly: boolean }) {
  const router = useRouter();
  const [p, setP] = useState(initial);
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [error, setError] = useState('');
  const set = <K extends keyof Profile>(k: K) => (v: Profile[K]) => {
    setP((cur) => ({ ...cur, [k]: v }));
    setState('idle');
  };

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setState('saving');
    const res = await fetch('/api/career-profile', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...p, targetLevel: p.targetLevel ?? '' }),
    }).catch(() => null);
    if (!res?.ok) {
      const data = res ? await res.json().catch(() => ({})) : {};
      setError(data.error || 'Could not save. Check your connection and try again.');
      return setState('error');
    }
    setState('saved');
    router.refresh();
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-6">
      <fieldset disabled={readOnly} className="flex flex-col gap-6">
        <ChipInput id="keywords" label="Roles" hint="Job titles to collect, e.g. frontend developer." values={p.keywords} onChange={set('keywords')} placeholder="Add a role" />
        <ChipInput id="skills" label="Skills" hint="Matched against every posting to score fit. Your CV adds its own." values={p.skills} onChange={set('skills')} placeholder="Add a skill" />
        <ChipInput id="locations" label="Places" hint="Where you can work on-site. Remote jobs open to you are always kept." values={p.locations} onChange={set('locations')} placeholder="e.g. Jakarta" />
        <ChipInput id="exclude" label="Leave out" hint="Postings that mention these are flagged." values={p.excludeKeywords} onChange={set('excludeKeywords')} placeholder="e.g. sales" />
        <fieldset>
          <legend className="label">Level</legend>
          <div role="radiogroup" className="flex flex-wrap gap-2">
            {LEVELS.map(([v, text]) => (
              <button key={v} type="button" role="radio" aria-checked={p.targetLevel === v} className="chip" onClick={() => set('targetLevel')(p.targetLevel === v ? null : v)}>
                {text}
              </button>
            ))}
          </div>
        </fieldset>
      </fieldset>
      {readOnly ? (
        <p className="meta">The demo profile is fixed. Sign in with your own account to change it.</p>
      ) : (
        <div className="flex items-center gap-3">
          <button className="btn btn-pen" disabled={state === 'saving'}>{state === 'saving' ? 'Saving and rescoring…' : 'Save'}</button>
          <p role="status" aria-live="polite" className="meta">
            {state === 'saved' ? 'Saved. Your jobs were scored again.' : state === 'error' ? error : ''}
          </p>
        </div>
      )}
    </form>
  );
}
