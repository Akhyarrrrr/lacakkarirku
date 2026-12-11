const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function getText(url: string, accept = 'application/json, text/html;q=0.9, */*;q=0.8'): Promise<string> {
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: accept }, signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`${new URL(url).hostname} answered ${res.status}`);
  return res.text();
}

export async function getJson<T = unknown>(url: string): Promise<T> {
  const text = await getText(url);
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(`${new URL(url).hostname} did not return JSON (blocked?)`);
  }
}

/** Calls `fn` for each keyword one after another with a polite gap, keeping partial results. */
export async function perKeyword<T>(keywords: string[], fn: (keyword: string) => Promise<T[]>, max = 6, gapMs = 300) {
  const out: T[] = [];
  const errors: string[] = [];
  for (const keyword of keywords.slice(0, max)) {
    try {
      out.push(...(await fn(keyword)));
    } catch (e) {
      errors.push(e instanceof Error ? e.message : String(e));
    }
    await sleep(gapMs);
  }
  if (!out.length && errors.length) throw new Error(errors[0]);
  return out;
}
