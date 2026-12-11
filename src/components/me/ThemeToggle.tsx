'use client';

import { useEffect, useState } from 'react';

const OPTIONS = [['system', 'Match device'], ['light', 'Light'], ['dark', 'Dark']] as const;
type Theme = (typeof OPTIONS)[number][0];

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>('system');
  useEffect(() => {
    const saved = localStorage.getItem('theme');
    if (saved === 'light' || saved === 'dark') setTheme(saved);
  }, []);
  function choose(t: Theme) {
    setTheme(t);
    if (t === 'system') {
      localStorage.removeItem('theme');
      delete document.documentElement.dataset.theme;
    } else {
      localStorage.setItem('theme', t);
      document.documentElement.dataset.theme = t;
    }
  }
  return (
    <div role="radiogroup" aria-label="Appearance" className="flex flex-wrap gap-2">
      {OPTIONS.map(([v, label]) => (
        <button key={v} type="button" role="radio" aria-checked={theme === v} className="chip" onClick={() => choose(v)}>{label}</button>
      ))}
    </div>
  );
}
