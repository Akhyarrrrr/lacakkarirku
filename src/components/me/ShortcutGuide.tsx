'use client';

import { Check, Copy, Info } from 'lucide-react';
import { useState } from 'react';

export function ShortcutGuide({ origin }: { origin: string }) {
  const url = `${origin}/dashboard/add?url=`;
  const [copied, setCopied] = useState(false);
  return (
    <div>
      <p className="meta">Share a job from LinkedIn, JobStreet, Glints or any browser straight into LacakKarirku. Set it up once in the Shortcuts app:</p>
      <ol className="mt-3 list-decimal pl-5 leading-relaxed">
        <li>Open <strong>Shortcuts</strong> and tap <strong>+</strong> to make a new shortcut.</li>
        <li>Tap the <Info size={16} className="inline align-[-3px]" aria-label="details" /> button and turn on <strong>Show in Share Sheet</strong>; set it to receive <strong>URLs</strong>.</li>
        <li>Add the action <strong>Open URLs</strong> and paste the link below, then add <strong>Shortcut Input</strong> right after it.</li>
        <li>Name it <strong>Send to LacakKarirku</strong>.</li>
      </ol>
      <div className="mt-3 flex items-center gap-2">
        <code className="num min-w-0 flex-1 truncate rounded-[var(--radius-control)] bg-paper-sunk px-3 py-2.5 text-sm">{url}</code>
        <button
          type="button"
          className="btn shrink-0"
          onClick={async () => {
            await navigator.clipboard.writeText(url).catch(() => {});
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }}
        >
          {copied ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />} {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <p className="meta mt-2">Then, in any app: Share → Send to LacakKarirku. The job opens here, filled in, ready to save.</p>
    </div>
  );
}
