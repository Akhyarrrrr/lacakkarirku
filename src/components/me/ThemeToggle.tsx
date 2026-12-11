'use client';

import { useSyncExternalStore } from 'react';

const OPTIONS = [['system', 'Match device'], ['light', 'Light'], ['dark', 'Dark']] as const;
type Theme = (typeof OPTIONS)[number][0];
const EVENT = 'theme-change';

function readTheme(): Theme {
  const saved = localStorage.getItem('theme');
  return saved === 'light' || saved === 'dark' ? saved : 'system';
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

function applyTheme(t: Theme) {
  const root = document.documentElement;
  if (t === 'system') {
    localStorage.removeItem('theme');
    delete root.dataset.theme;
  } else {
    localStorage.setItem('theme', t);
    root.dataset.theme = t;
  }
  window.dispatchEvent(new Event(EVENT));
}

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, readTheme, () => 'system' as Theme);
  return (
    <div role="radiogroup" aria-label="Appearance" className="flex flex-wrap gap-2">
      {OPTIONS.map(([v, label]) => (
        <button key={v} type="button" role="radio" aria-checked={theme === v} className="chip" onClick={() => applyTheme(v)}>{label}</button>
      ))}
    </div>
  );
}
