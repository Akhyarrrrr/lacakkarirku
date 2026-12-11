import type { RemoteScope, WorkMode } from './jobs/types';
import type { Flag } from './fit/flags';

export type InboxJob = {
  id: string;
  title: string;
  company: string;
  location: string;
  workMode: WorkMode;
  remoteScope: RemoteScope;
  sources: string[];
  postedAt: Date | null;
  link: string;
  fit: number | null;
  reasons: string[];
  flags: Flag[];
  method: string | null;
};

/** Best fit first, newest first within a fit, unscored last. */
export function sortInbox(jobs: InboxJob[]): InboxJob[] {
  return [...jobs].sort((a, b) => (b.fit ?? 0) - (a.fit ?? 0) || (b.postedAt?.getTime() ?? 0) - (a.postedAt?.getTime() ?? 0));
}
