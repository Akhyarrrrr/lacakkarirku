export type Brief = { fit: 1 | 2 | 3 | 4 | 5; reasons: string[]; redFlags: string[] };

const strings = (value: unknown, max: number) =>
  (Array.isArray(value) ? value : [])
    .filter((v): v is string => typeof v === 'string' && v.trim() !== '')
    .map((v) => v.trim().slice(0, 200))
    .slice(0, max);

/** Reads the model's answer; null when it holds no usable JSON. */
export function parseBrief(text: string): Brief | null {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
  const fit = Number(data.fit);
  if (!Number.isFinite(fit)) return null;
  const reasons = strings(data.reasons, 3);
  if (!reasons.length) return null;
  return { fit: Math.min(5, Math.max(1, Math.round(fit))) as Brief['fit'], reasons, redFlags: strings(data.redFlags, 3) };
}
