/**
 * The job link from /dashboard/add?url=… as the iPhone Shortcut sends it: often not encoded,
 * so everything after "url=" is the link (its own ? and & included), sometimes wrapped in shared text.
 */
export function sharedUrl(search: string): string {
  const at = search.search(/[?&]url=/);
  if (at < 0) return '';
  let raw = search.slice(at + 5);
  try {
    raw = decodeURIComponent(raw);
  } catch {
    // Not fully encoded: keep it as it came.
  }
  return raw.match(/https?:\/\/\S+/i)?.[0] ?? '';
}
