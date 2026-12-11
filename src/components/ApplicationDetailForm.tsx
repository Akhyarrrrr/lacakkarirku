'use client';

import { CalendarPlus, ChevronDown } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { APPLICATION_STATUSES } from '@/lib/application-status';

type Props = {
  id: string;
  status: string;
  followUpDate: string; // YYYY-MM-DD in Jakarta time, or ''
  contactName: string;
  contactEmail: string;
  notes: string;
};

const jakartaDate = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
const inDays = (n: number) => jakartaDate(new Date(Date.now() + n * 86_400_000));

export default function ApplicationDetailForm({ id, status, followUpDate, contactName, contactEmail, notes }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function patch(body: Record<string, unknown>, done?: string) {
    setBusy(true);
    setMessage('');
    const res = await fetch(`/api/applications/${id}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }).catch(() => null);
    setBusy(false);
    if (!res?.ok) {
      const data = res ? await res.json().catch(() => ({})) : {};
      setMessage(data.error || 'Could not save. Check your connection and try again.');
      return false;
    }
    if (done) setMessage(done);
    router.refresh();
    return true;
  }

  // Follow-ups are set for 09:00 Jakarta time on the chosen day.
  const setFollowUp = (date: string) => patch({ followUpAt: date ? `${date}T09:00:00+07:00` : '' }, date ? 'Follow-up set' : 'Follow-up cleared');

  return (
    <div className="mt-6 flex flex-col gap-6">
      <label className="block">
        <span className="label">Status</span>
        <select className="field" defaultValue={status} disabled={busy} onChange={(e) => patch({ status: e.target.value }, 'Status updated')}>
          {APPLICATION_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </label>

      <div>
        <label htmlFor="follow-up" className="label">Follow up on</label>
        <div className="flex gap-2">
          <input id="follow-up" type="date" className="field" defaultValue={followUpDate} key={followUpDate} disabled={busy} onChange={(e) => setFollowUp(e.target.value)} />
          {followUpDate && (
            <a className="btn shrink-0" href={`/api/applications/${id}/calendar`} aria-label="Add the follow-up to your calendar">
              <CalendarPlus size={18} aria-hidden /> Calendar
            </a>
          )}
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" className="chip" disabled={busy} onClick={() => setFollowUp(inDays(3))}>In 3 days</button>
          <button type="button" className="chip" disabled={busy} onClick={() => setFollowUp(inDays(7))}>In a week</button>
          {followUpDate && <button type="button" className="chip" disabled={busy} onClick={() => setFollowUp('')}>Clear</button>}
        </div>
      </div>

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const note = String(new FormData(form).get('note') ?? '').trim();
          if (note && (await patch({ note }, 'Note added'))) form.reset();
        }}
      >
        <label htmlFor="note" className="label">Add to the timeline</label>
        <textarea id="note" name="note" rows={2} maxLength={2000} className="field" placeholder="e.g. Recruiter called, interview on Monday" />
        <button className="btn mt-2" disabled={busy}>Add note</button>
      </form>

      <details className="group">
        <summary className="btn btn-quiet -ml-3 cursor-pointer list-none">
          Contact and notes <ChevronDown size={18} aria-hidden className="transition-transform group-open:rotate-180" />
        </summary>
        <form
          className="mt-2 flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            patch({ contactName: f.get('contactName'), contactEmail: f.get('contactEmail'), notes: f.get('notes') }, 'Saved');
          }}
        >
          <label className="block">
            <span className="label">Contact name</span>
            <input name="contactName" className="field" defaultValue={contactName} autoComplete="off" />
          </label>
          <label className="block">
            <span className="label">Contact email</span>
            <input name="contactEmail" type="email" className="field" defaultValue={contactEmail} autoComplete="off" />
          </label>
          <label className="block">
            <span className="label">Notes</span>
            <textarea name="notes" rows={4} className="field" defaultValue={notes} />
          </label>
          <button className="btn self-start" disabled={busy}>Save</button>
        </form>
      </details>

      <p role="status" aria-live="polite" className="meta min-h-5">{message}</p>
    </div>
  );
}
