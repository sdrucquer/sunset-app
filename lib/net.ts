// Small helper for the public data services the app reads. Every call is cached
// by the platform, has a timeout, and returns null instead of throwing so a slow
// or broken service never takes a screen down.
const UA = "sunset-app beta (github.com/sdrucquer/sunset-app)";

export async function getJson<T>(url: string, revalidateSeconds: number, timeoutMs = 8000): Promise<T | null> {
  try {
    const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" }, next: { revalidate: revalidateSeconds }, signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export const HOUR = 3600;
export const DAY = 86400;
