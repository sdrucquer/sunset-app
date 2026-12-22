import { cookies } from "next/headers";
import { CANDIDATES } from "./candidates";
import { dbConfigured, sql } from "./db";
import { mineToSpot, parseMine } from "./mine";
import { listSpots } from "./lists";
import { SPOTS, type Spot } from "./spots";

// Spots we researched can gain photos or fixes after they were approved.
const latest = (s: Spot): Spot => CANDIDATES.find((c) => c.spot.id === s.id)?.spot ?? s;

let kept: { at: number; spots: Spot[] } | null = null;

/** Spots approved on the review page. Remembered for a minute. */
export async function approvedSpots(fresh = false): Promise<Spot[]> {
  if (!dbConfigured()) return [];
  if (kept && !fresh && Date.now() - kept.at < 60000) return kept.spots;
  try {
    const rows = await sql()`select data from approved_spots order by created_at`;
    kept = { at: Date.now(), spots: rows.map((r) => latest(JSON.parse(r.data as string) as Spot)) };
  } catch {
    kept = { at: Date.now(), spots: kept?.spots ?? [] };
  }
  return kept.spots;
}
export function forgetApproved() {
  kept = null;
}

/** Everything the public can see. */
export async function publicSpots(): Promise<Spot[]> {
  const more = await approvedSpots();
  const ids = new Set(SPOTS.map((s) => s.id));
  return [...SPOTS, ...more.filter((s) => !ids.has(s.id))];
}

export async function findPublicSpot(id: string): Promise<Spot | undefined> {
  return (await publicSpots()).find((s) => s.id === id);
}

/** Private spots this phone can see: its own, and the ones in shared lists its person is in. */
export async function mySpots(): Promise<Spot[]> {
  return [...parseMine((await cookies()).get("mine")?.value).map(mineToSpot), ...(await listSpots())];
}

export async function findSpot(id: string): Promise<Spot | undefined> {
  return /^(mine|list)-/.test(id) ? (await mySpots()).find((s) => s.id === id) : findPublicSpot(id);
}
