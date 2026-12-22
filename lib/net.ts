// Small helper for the public data services the app reads. Every call is cached
// by the platform, has a timeout, and returns null instead of throwing so a slow
// or broken service never takes a screen down.
const UA = "sunset-app beta (github.com/sdrucquer/sunset-app)";

async function once<T>(url: string, revalidateSeconds: number, timeoutMs: number): Promise<T | null> {
  try {
    const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" }, next: { revalidate: revalidateSeconds }, signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

// The same address asked for twice at once is fetched once.
const inFlight = new Map<string, Promise<unknown>>();

/** One retry after a short pause: the free services drop the odd request. */
export function getJson<T>(url: string, revalidateSeconds: number, timeoutMs = 8000): Promise<T | null> {
  const already = inFlight.get(url);
  if (already) return already as Promise<T | null>;
  const work = (async () => {
    const first = await once<T>(url, revalidateSeconds, timeoutMs);
    if (first !== null) return first;
    await new Promise((r) => setTimeout(r, 600));
    return once<T>(url, revalidateSeconds, timeoutMs);
  })().finally(() => inFlight.delete(url));
  inFlight.set(url, work);
  return work;
}

export const HOUR = 3600;
export const DAY = 86400;
