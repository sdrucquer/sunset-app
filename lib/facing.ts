import { dbConfigured, sql } from "./db";
import type { Spot } from "./spots";

/** What a place is good for: sunset only, sunrise only, or both. */
export type Good = "s" | "r" | "b";
export type Votes = { s: number; r: number; b: number };
export const isGood = (v: unknown): v is Good => v === "s" || v === "r" || v === "b";
const NEEDED = 3;

/**
 * People can take a spot off one end of the day once three or more have answered and
 * three quarters agree. They can't add one by themselves: a gate may be shut at that
 * hour, so that waits for the review page.
 */
export function agreed(now: { sunset: boolean; sunrise: boolean }, v: Votes, set?: Good): { sunset: boolean; sunrise: boolean } {
  if (set) return { sunset: set !== "r", sunrise: set !== "s" };
  const n = v.s + v.r + v.b;
  if (n < NEEDED) return now;
  const next = { sunset: now.sunset && (v.s + v.b) / n > 0.25, sunrise: now.sunrise && (v.r + v.b) / n > 0.25 };
  return next.sunset || next.sunrise ? next : now;
}
export const goodOf = (s: Spot): Good => (s.sunset === false ? "r" : s.sunrise.ok ? "b" : "s");

type Known = { votes: Map<string, Votes>; set: Map<string, { good: Good; seen: number }> };
let kept: { at: number; known: Known } | null = null;
export async function readFacing(): Promise<Known> {
  if (!dbConfigured()) return { votes: new Map(), set: new Map() };
  if (kept && Date.now() - kept.at < 10000) return kept.known;
  const known: Known = { votes: new Map(), set: new Map() };
  try {
    const [votes, set] = await Promise.all([sql()`select spot_id, good, count(*)::int as n from facing_votes group by spot_id, good`, sql()`select spot_id, good, seen from facing_set`]);
    for (const r of votes) {
      const v = known.votes.get(r.spot_id as string) ?? { s: 0, r: 0, b: 0 };
      v[r.good as Good] = Number(r.n);
      known.votes.set(r.spot_id as string, v);
    }
    for (const r of set) known.set.set(r.spot_id as string, { good: r.good as Good, seen: Number(r.seen) });
  } catch {}
  kept = { at: Date.now(), known };
  return known;
}
export function forgetFacing() {
  kept = null;
}

export function withFacing(spot: Spot, { votes, set }: Known): Spot {
  const v = votes.get(spot.id);
  const picked = set.get(spot.id)?.good;
  if (!v && !picked) return spot;
  const before = { sunset: spot.sunset !== false, sunrise: spot.sunrise.ok };
  const after = agreed(before, v ?? { s: 0, r: 0, b: 0 }, picked);
  if (after.sunset === before.sunset && after.sunrise === before.sunrise) return spot;
  const note = after.sunrise === before.sunrise ? spot.sunrise.note : after.sunrise ? "Check the hours before an early start" : "People who've been say this one is for sunsets";
  return { ...spot, sunset: after.sunset, sunrise: { ok: after.sunrise, note } };
}
