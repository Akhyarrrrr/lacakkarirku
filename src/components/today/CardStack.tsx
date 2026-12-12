'use client';

import { Bookmark, Info, X } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { InboxJob } from '@/lib/inbox-sort';
import { ago } from '@/lib/job-display';
import { JobCard } from './JobCard';
import { PenMark } from './PenMark';

type Decision = 'save' | 'skip';
type Phase = 'idle' | 'drag' | 'settle' | 'mark' | 'exit';
type Toast = { job: InboxJob; text: string; undo?: Decision };

const THRESHOLD = 100; // px
const VELOCITY = 500; // px per second
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const REDUCED = '(prefers-reduced-motion: reduce)';
function subscribeReduced(onChange: () => void) {
  const mq = window.matchMedia(REDUCED);
  mq.addEventListener('change', onChange);
  return () => mq.removeEventListener('change', onChange);
}
const useReducedMotion = () => useSyncExternalStore(subscribeReduced, () => window.matchMedia(REDUCED).matches, () => false);

function CountUp({ to, reduced }: { to: number; reduced: boolean }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (reduced) return;
    const started = performance.now();
    let frame = requestAnimationFrame(function tick(t) {
      const p = Math.min(1, (t - started) / 700);
      setN(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [to, reduced]);
  return <>{reduced ? to : n}</>;
}

export function CardStack({ jobs, newCount, lastRun, nowIso, children }: { jobs: InboxJob[]; newCount: number; lastRun: string | null; nowIso: string; children?: React.ReactNode }) {
  const router = useRouter();
  const reduced = useReducedMotion();
  const now = new Date(nowIso);
  const [queue, setQueue] = useState(jobs);
  const [phase, setPhase] = useState<Phase>('idle');
  const [dx, setDx] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [markProgress, setMarkProgress] = useState(0);
  const [toast, setToast] = useState<Toast | null>(null);
  const pointer = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null);
  const samples = useRef<{ x: number; t: number }[]>([]);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const top = queue[0];
  const hour = Number(now.toLocaleString('en-GB', { hour: 'numeric', hour12: false, timeZone: 'Asia/Jakarta' }));
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const busy = phase === 'mark' || phase === 'exit';

  function showToast(t: Toast) {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(t);
    toastTimer.current = setTimeout(() => setToast(null), 5000);
  }

  async function send(job: InboxJob, decision: Decision | 'undo') {
    const res = await fetch('/api/triage', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jobId: job.id, decision }),
    }).catch(() => null);
    return Boolean(res?.ok);
  }

  async function decide(decision: Decision, fromDrag: boolean) {
    if (!top || busy) return;
    const job = top;
    const d = decision === 'save' ? 1 : -1;
    setDir(d);
    const sending = send(job, decision);
    if (!fromDrag && !reduced) {
      setMarkProgress(0);
      setPhase('mark');
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      setMarkProgress(1);
      await wait(360);
    }
    setPhase('exit');
    await wait(reduced ? 0 : 260);
    setQueue((q) => q.filter((j) => j.id !== job.id));
    setDx(0);
    setPhase('idle');
    if (await sending) {
      showToast({ job, text: decision === 'save' ? 'Saved to Applications' : 'Skipped', undo: decision });
    } else {
      setQueue((q) => [job, ...q.filter((j) => j.id !== job.id)]);
      showToast({ job, text: `Could not ${decision} this job. Check your connection and try again.` });
    }
  }

  async function undo() {
    if (!toast?.undo) return;
    const { job } = toast;
    setToast(null);
    setQueue((q) => [job, ...q.filter((j) => j.id !== job.id)]);
    if (!(await send(job, 'undo'))) {
      setQueue((q) => q.filter((j) => j.id !== job.id));
      showToast({ job, text: 'Could not undo. Check your connection and try again.' });
    }
  }

  function onPointerDown(e: React.PointerEvent) {
    if (busy || !e.isPrimary || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointer.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
    samples.current = [{ x: e.clientX, t: e.timeStamp }];
    setPhase('drag');
  }

  function onPointerMove(e: React.PointerEvent) {
    const p = pointer.current;
    if (!p || p.id !== e.pointerId) return;
    const x = e.clientX - p.x;
    if (!p.moved && Math.abs(x) < 6) return;
    p.moved = true;
    setDx(x);
    samples.current = [...samples.current.filter((s) => e.timeStamp - s.t < 100), { x: e.clientX, t: e.timeStamp }];
  }

  function onPointerUp(e: React.PointerEvent) {
    const p = pointer.current;
    if (!p || p.id !== e.pointerId) return;
    pointer.current = null;
    if (!p.moved) {
      setPhase('idle');
      router.push(`/dashboard/jobs/${top.id}`);
      return;
    }
    const first = samples.current[0];
    const dt = (e.timeStamp - first.t) / 1000;
    const v = dt > 0 ? (e.clientX - first.x) / dt : 0;
    if (dx > THRESHOLD || v > VELOCITY) return void decide('save', true);
    if (dx < -THRESHOLD || v < -VELOCITY) return void decide('skip', true);
    setPhase('settle');
    setDx(0);
    setTimeout(() => setPhase((ph) => (ph === 'settle' ? 'idle' : ph)), 420);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'ArrowRight') decide('save', false);
    else if (e.key === 'ArrowLeft') decide('skip', false);
    else if (e.key === 'Enter' && top) router.push(`/dashboard/jobs/${top.id}`);
  }

  // Card motion and the pen mark, per phase.
  const pull = Math.min(1, Math.abs(dx) / THRESHOLD);
  const mark =
    phase === 'drag' || phase === 'settle'
      ? { kind: dx > 0 ? 'circle' : dx < 0 ? 'strike' : null, progress: pull, animate: phase === 'settle' }
      : phase === 'mark' || phase === 'exit'
        ? { kind: dir > 0 ? 'circle' : 'strike', progress: phase === 'exit' ? Math.max(markProgress, 1) : markProgress, animate: true }
        : { kind: null, progress: 0, animate: false };
  // Reduced motion: the card stays put; only the pen mark shows where the drag is heading.
  const cardStyle: React.CSSProperties = reduced
    ? {}
    : phase === 'exit'
      ? { transform: `translateX(${dir * 130}%) rotate(${dir * 9}deg)`, opacity: 0, transition: 'transform 260ms var(--ease-out), opacity 260ms var(--ease-out)' }
      : phase === 'drag'
        ? { transform: `translateX(${dx}px) rotate(${dx * 0.04}deg)`, transition: 'none' }
        : { transform: 'none', transition: 'transform var(--dur-swipe) var(--spring-swipe)' };
  const lift = phase === 'exit' ? 1 : phase === 'drag' ? pull : 0;

  return (
    <div className="one-screen">
      <header>
        <p className="meta num">
          {now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Jakarta' })}
        </p>
        <h1 className="head mt-1 text-[length:var(--text-2xl)]">{greeting}</h1>
        <p className="hand num mt-1 text-[22px] text-pen">
          <CountUp to={newCount} reduced={reduced} /> new since yesterday{queue.length ? `, ${queue.length} to go` : ''}
        </p>
      </header>
      {children}

      {top ? (
        <section aria-label="Jobs to review" className="mt-7 flex flex-1 flex-col">
          <div className="relative max-h-[520px] min-h-[300px] flex-1 lg:h-[520px] lg:flex-none">
            {queue[1] && (
              <div
                aria-hidden
                className="absolute inset-0"
                style={{
                  transform: `translateY(${18 - lift * 18}px) scale(${0.95 + lift * 0.05})`,
                  transition: phase === 'drag' ? 'none' : 'transform var(--dur-slow) var(--ease-out)',
                }}
              >
                <JobCard job={queue[1]} now={now} />
              </div>
            )}
            <div
              key={top.id}
              role="group"
              tabIndex={0}
              aria-roledescription="job card"
              aria-describedby="swipe-hint"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              onKeyDown={onKeyDown}
              className="absolute inset-0 cursor-grab touch-pan-y active:cursor-grabbing"
              style={cardStyle}
            >
              <JobCard job={top} now={now} top />
              <PenMark kind={mark.kind as 'circle' | 'strike' | null} progress={mark.progress} animate={mark.animate} />
            </div>
          </div>
          <p id="swipe-hint" className="sr-only">Swipe right or press the right arrow to save. Swipe left or press the left arrow to skip. Press Enter to read the details.</p>

          <div className="mt-5 grid grid-cols-[1fr_auto_1fr] gap-3">
            <button className="btn btn-lg" onClick={() => decide('skip', false)} disabled={busy}>
              <X size={20} strokeWidth={2.6} aria-hidden /> Skip
            </button>
            <Link className="btn btn-lg w-14 px-0" href={`/dashboard/jobs/${top.id}`} aria-label="Details">
              <Info size={20} strokeWidth={2.4} aria-hidden />
            </Link>
            <button className="btn btn-lg btn-pen" onClick={() => decide('save', false)} disabled={busy}>
              <Bookmark size={19} strokeWidth={2.6} aria-hidden /> Save
            </button>
          </div>
        </section>
      ) : (
        <section className="box mt-7 flex flex-col items-center px-6 py-8 text-center">
          <svg aria-hidden width="76" height="76" viewBox="0 0 80 80" fill="none">
            <rect x="10" y="10" width="60" height="60" rx="12" stroke="var(--ink)" strokeWidth="4" />
            <path className="pen-draw" pathLength={1} d="M22 42l12 12 26-30" stroke="var(--tick)" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <h2 className="head mt-4 text-[length:var(--text-xl)]">All caught up for today</h2>
          <p className="hand mt-1 text-[22px] text-pen">Nice work. New picks land every morning.</p>
          <p className="meta mt-3 max-w-prose">
            Last collection {lastRun ? ago(lastRun, now) : 'not run yet'}. A job that fits you well also comes as a notification.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link className="btn btn-pen" href="/dashboard/jobs">Search all jobs</Link>
            <Link className="btn" href="/dashboard/applications">Applications</Link>
          </div>
        </section>
      )}

      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(80px+env(safe-area-inset-bottom))] z-50 flex justify-center px-4 lg:bottom-6"
      >
        {toast && (
          <div className="box pointer-events-auto flex w-full max-w-md items-center gap-3 py-2 pl-4 pr-2 shadow-[var(--shadow-lift)]">
            {toast.undo && (
              <span key={toast.job.id + toast.undo} className={`hand stamp shrink-0 text-[30px] ${toast.undo === 'save' ? 'text-tick' : 'text-ink-soft'}`}>
                {toast.undo === 'save' ? 'Saved!' : 'Skipped'}
              </span>
            )}
            <p className="min-w-0 flex-1 text-sm">
              {toast.undo ? <span className="block truncate text-ink-soft">{toast.job.title}</span> : <span className="font-semibold">{toast.text}</span>}
            </p>
            {toast.undo && <button className="btn btn-quiet min-h-10" onClick={undo}>Undo</button>}
          </div>
        )}
      </div>
    </div>
  );
}
