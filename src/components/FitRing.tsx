import { fitLabel } from '@/lib/job-display';

const RING = 'M31 5C15 5 5 16 6 31c1 15 13 26 27 25 14-1 24-12 23-26C55 15 44 4 28 6';

/** The fit score as the user would mark it in a planner: a number circled in marker, the label written beside it. */
export function FitRing({ fit, size = 60, label = true }: { fit: number | null; size?: number; label?: boolean }) {
  const strong = (fit ?? 0) >= 4;
  return (
    <div className="flex items-center gap-2.5">
      <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }} aria-label={fit ? `Fit ${fit} of 5, ${fitLabel(fit)}` : 'Not scored yet'} role="img">
        <svg aria-hidden viewBox="0 0 62 62" className="absolute inset-0 h-full w-full overflow-visible" fill="none">
          <path d={RING} stroke={strong ? 'var(--pen)' : 'var(--rule)'} strokeWidth="3" strokeLinecap="round" />
        </svg>
        <span className="hand num" style={{ fontSize: size * 0.56 }}>{fit ?? '–'}</span>
      </div>
      {label && (
        <span aria-hidden className={`hand max-w-[5.5em] text-[20px] ${strong ? 'text-pen' : 'text-ink-soft'}`}>{fitLabel(fit)}</span>
      )}
    </div>
  );
}
