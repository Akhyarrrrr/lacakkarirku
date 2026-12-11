'use client';

import { useEffect, useState } from 'react';

type State = 'loading' | 'ios-install' | 'unsupported' | 'denied' | 'off' | 'on' | 'not-configured';

function keyBytes(base64: string) {
  const padded = (base64 + '='.repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
}

const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;

export function InstallGuide() {
  const [state, setState] = useState<State>('loading');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
      if (!supported) return setState(isIos() && !isStandalone() ? 'ios-install' : 'unsupported');
      if (Notification.permission === 'denied') return setState('denied');
      const reg = await navigator.serviceWorker.ready;
      setState((await reg.pushManager.getSubscription()) ? 'on' : 'off');
    })().catch(() => setState('unsupported'));
  }, []);

  async function enable() {
    setBusy(true);
    setError('');
    try {
      if ((await Notification.requestPermission()) !== 'granted') return setState(Notification.permission === 'denied' ? 'denied' : 'off');
      const keyRes = await fetch('/api/push/subscribe');
      if (keyRes.status === 503) return setState('not-configured');
      const { publicKey } = await keyRes.json();
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) });
      const res = await fetch('/api/push/subscribe', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(sub.toJSON()) });
      if (!res.ok) {
        await sub.unsubscribe();
        throw new Error((await res.json().catch(() => ({}))).error);
      }
      setState('on');
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'Could not turn notifications on. Try again.');
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub) {
      await fetch('/api/push/subscribe', { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint }) }).catch(() => {});
      await sub.unsubscribe();
    }
    setState('off');
    setBusy(false);
  }

  return (
    <div>
      {state === 'ios-install' && (
        <>
          <p>On iPhone, notifications need the app on your Home Screen:</p>
          <ol className="mt-2 list-decimal pl-5 leading-relaxed">
            <li>Tap the Share button in Safari.</li>
            <li>Choose <strong>Add to Home Screen</strong>, then <strong>Add</strong>.</li>
            <li>Open LacakKarirku from the Home Screen and come back to Me.</li>
          </ol>
        </>
      )}
      {state === 'unsupported' && <p className="meta">This browser cannot show notifications.</p>}
      {state === 'denied' && <p className="meta">Notifications are blocked for this app. Allow them in your device settings, then reload.</p>}
      {state === 'not-configured' && <p className="meta">Notifications are not set up on the server yet.</p>}
      {state === 'off' && (
        <>
          <p className="meta">A morning digest, follow-up reminders, and a heads-up when a job fits you well (at most three a day).</p>
          <button className="btn btn-pen mt-3" onClick={enable} disabled={busy}>{busy ? 'Turning on…' : 'Turn on notifications'}</button>
        </>
      )}
      {state === 'on' && (
        <div className="flex flex-wrap items-center gap-3">
          <p className="font-semibold">Notifications are on for this device.</p>
          <button className="btn btn-quiet" onClick={disable} disabled={busy}>Turn off</button>
        </div>
      )}
      <p role="status" aria-live="polite" className="meta mt-2">{error}</p>
    </div>
  );
}
