// The user's own marks on a job: a green marker circle to keep it, a pencil strike to skip it.
// `progress` 0..1 is how much of the stroke is drawn, so the mark follows the finger while dragging.

const PATHS = {
  circle: 'M30 18 C 12 4, 300 -6, 372 26 C 410 44, 404 150, 352 196 C 290 248, 60 246, 22 196 C -6 158, 6 70, 48 40',
  strike: 'M14 62 C 120 56, 260 52, 388 46',
};

export function PenMark({ kind, progress, animate }: { kind: 'circle' | 'strike' | null; progress: number; animate: boolean }) {
  if (!kind) return null;
  return (
    <svg aria-hidden className="pointer-events-none absolute inset-[-10px] z-10 overflow-visible" viewBox="0 0 400 240" preserveAspectRatio="none">
      <path
        d={PATHS[kind]}
        fill="none"
        stroke={kind === 'circle' ? 'var(--tick)' : 'var(--ink-soft)'}
        strokeOpacity={kind === 'circle' ? 1 : 0.7}
        strokeWidth={kind === 'circle' ? 6 : 4}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        pathLength={1}
        strokeDasharray="1 1"
        strokeDashoffset={1 - Math.min(1, Math.max(0, progress))}
        style={{ transition: animate ? 'stroke-dashoffset var(--dur-pen) var(--ease-out)' : 'none' }}
      />
    </svg>
  );
}
