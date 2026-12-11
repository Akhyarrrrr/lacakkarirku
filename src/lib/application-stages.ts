export const STAGES = [
  { key: 'saved', label: 'Saved', statuses: ['Saved'] },
  { key: 'applied', label: 'Applied', statuses: ['Applied'] },
  { key: 'process', label: 'In process', statuses: ['Assessment', 'Interview'] },
  { key: 'closed', label: 'Closed', statuses: ['Offer', 'Rejected', 'Archived'] },
] as const;

export type StageKey = (typeof STAGES)[number]['key'];

export const stageOf = (status: string): StageKey => STAGES.find((s) => (s.statuses as readonly string[]).includes(status))?.key ?? 'saved';

/** Where to land: the first stage, in order of urgency, that has anything in it. */
export function defaultStage(counts: Record<StageKey, number>): StageKey {
  return (['process', 'applied', 'saved', 'closed'] as const).find((k) => counts[k] > 0) ?? 'saved';
}
