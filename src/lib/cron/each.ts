/** Runs fn for every item in turn; a failure is recorded under its key and the rest still run. */
export async function eachSettled<T>(items: T[], key: (item: T) => string, fn: (item: T) => Promise<void>): Promise<Record<string, string>> {
  const errors: Record<string, string> = {};
  for (const item of items) {
    try {
      await fn(item);
    } catch (e) {
      errors[key(item)] = e instanceof Error ? e.message : String(e);
    }
  }
  return errors;
}
