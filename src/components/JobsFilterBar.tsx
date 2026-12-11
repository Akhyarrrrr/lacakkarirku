import { SlidersHorizontal } from 'lucide-react';
import Link from 'next/link';
import { AGE_OPTIONS, FIT_OPTIONS, WORK_OPTIONS, type SearchFilters } from '@/lib/search-jobs';

const labelOf = (options: readonly (readonly [string, string])[], v: string) => options.find(([k]) => k === v)?.[1] ?? v;

function Select({ name, label, value, options }: { name: string; label: string; value: string; options: readonly (readonly [string, string])[] }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <select name={name} defaultValue={value} className="field">
        {options.map(([v, text]) => (
          <option key={v} value={v}>{text}</option>
        ))}
      </select>
    </label>
  );
}

/** A plain GET form: works before any JavaScript loads, and the URL keeps the search. */
export default function JobsFilterBar({ filters, sources }: { filters: SearchFilters; sources: string[] }) {
  const summary = [
    filters.work && labelOf(WORK_OPTIONS, filters.work),
    filters.loc,
    filters.src,
    filters.age && labelOf(AGE_OPTIONS, filters.age),
    filters.fit && labelOf(FIT_OPTIONS, filters.fit),
  ].filter(Boolean);
  const active = summary.length;
  return (
    <form role="search" method="get" action="/dashboard/jobs" className="mt-4">
      <div className="flex gap-2">
        <label htmlFor="q" className="sr-only">Search jobs</label>
        <input id="q" name="q" type="search" defaultValue={filters.q} placeholder="Role, company or skill" className="field" enterKeyHint="search" />
        <button className="btn btn-pen shrink-0">Search</button>
      </div>
      <details className="group mt-2">
        <summary className="btn btn-quiet -ml-3 max-w-full cursor-pointer list-none justify-start">
          <span className="inline-flex shrink-0 items-center gap-2"><SlidersHorizontal size={18} aria-hidden /> Filters</span>
          {active > 0 && <span className="truncate font-normal text-ink-soft">{summary.join(' · ')}</span>}
        </summary>
        <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Select name="work" label="Work" value={filters.work} options={WORK_OPTIONS} />
          <label className="block">
            <span className="label">Location</span>
            <input name="loc" defaultValue={filters.loc} placeholder="e.g. Jakarta" className="field" />
          </label>
          <Select name="src" label="Source" value={filters.src} options={[['', 'All sources'], ...sources.map((s) => [s, s] as const)]} />
          <Select name="age" label="Posted" value={filters.age} options={AGE_OPTIONS} />
          <Select name="fit" label="Fit" value={filters.fit} options={FIT_OPTIONS} />
        </div>
        <div className="mt-3 flex gap-2">
          <button className="btn">Apply filters</button>
          {active > 0 && <Link className="btn btn-quiet" href={filters.q ? `/dashboard/jobs?q=${encodeURIComponent(filters.q)}` : '/dashboard/jobs'}>Clear filters</Link>}
        </div>
      </details>
    </form>
  );
}
