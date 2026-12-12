/** A page title with a highlighter stroke, an optional handwritten note under it and an optional action on the right. */
export function PageHeader({ title, note, mark = 'mark', children }: { title: string; note?: React.ReactNode; mark?: string; children?: React.ReactNode }) {
  return (
    <header className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h1 className="head text-[length:var(--text-2xl)]">
          <span className={mark}>{title}</span>
        </h1>
        {note && <p className="hand mt-1.5 text-[22px] text-pen">{note}</p>}
      </div>
      {children}
    </header>
  );
}
