export type AppEvent = { at: string; kind: 'status' | 'note' | 'follow-up'; text: string };

export const MAX_EVENTS = 200;
const KINDS = new Set(['status', 'note', 'follow-up']);

/** Adds an event in time order, keeping the newest 200. */
export function addEvent(events: AppEvent[], e: AppEvent): AppEvent[] {
  return [...events, e].sort((a, b) => Date.parse(a.at) - Date.parse(b.at)).slice(-MAX_EVENTS);
}

/** Events from the jsonb column, skipping anything malformed. */
export function readEvents(value: unknown): AppEvent[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (e): e is AppEvent =>
      !!e && typeof e === 'object' && KINDS.has(e.kind) && typeof e.text === 'string' && !Number.isNaN(Date.parse(e.at)),
  );
}
