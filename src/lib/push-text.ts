export const INSTANT_PER_DAY = 3;

/** The morning digest line, or null when there is nothing worth a notification. */
export function digestText(newCount: number, highFit: number): string | null {
  if (newCount <= 0) return null;
  const jobs = `${newCount} new job${newCount === 1 ? '' : 's'}`;
  return highFit > 0 ? `${jobs} · ${highFit} fit 4+` : jobs;
}

/** Jobs worth an instant alert: fit 4+, best first, within the daily allowance. */
export function pickInstantAlerts(jobs: { id: string; fit: number }[], sentToday: number): string[] {
  const room = Math.max(0, INSTANT_PER_DAY - sentToday);
  return jobs
    .filter((j) => j.fit >= 4)
    .sort((a, b) => b.fit - a.fit)
    .slice(0, room)
    .map((j) => j.id);
}

const PUSH_HOSTS = ['fcm.googleapis.com', 'push.apple.com', 'push.services.mozilla.com', 'notify.windows.com'];

/** True for https endpoints of the browser push services (Chrome, Safari/iOS, Firefox, Edge). */
export function isPushEndpoint(endpoint: string): boolean {
  try {
    const url = new URL(endpoint);
    return url.protocol === 'https:' && !url.port && PUSH_HOSTS.some((h) => url.hostname === h || url.hostname.endsWith(`.${h}`));
  } catch {
    return false;
  }
}
