import { readFacing, withFacing } from "./facing";
import { cookies } from "next/headers";
import { CANDIDATES } from "./candidates";
import { dbConfigured, sql } from "./db";
import { mineToSpot, parseMine } from "./mine";
import { listSpots } from "./lists";
import { SPOTS, type Spot, type SunCheck } from "./spots";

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

/** What people saw at each spot, newest first. Remembered for ten seconds. */
let seen: { at: number; by: Map<string, SunCheck[]> } | null = null;
async function sightings(): Promise<Map<string, SunCheck[]>> {
  if (!dbConfigured()) return new Map();
  if (seen && Date.now() - seen.at < 10000) return seen.by;
  const by = new Map<string, SunCheck[]>();
  try {
    for (const r of await sql()`select spot_id, date, lost_min from sun_checks where kind = 'sunset' order by created_at desc limit 2000`) {
      const list = by.get(r.spot_id as string) ?? [];
      if (list.length < 30) by.set(r.spot_id as string, [...list, { date: r.date as string, lost: Number(r.lost_min) }]);
    }
  } catch {}
  seen = { at: Date.now(), by };
  return by;
}
export function forgetSightings() {
  seen = null;
}
const withChecks = async (spots: Spot[]): Promise<Spot[]> => {
  const by = await sightings();
  return spots.map((s) => (by.has(s.id) ? { ...s, checks: by.get(s.id) } : s));
};

/** The main photo picked for each public spot on the review page. Nothing anyone uploads gets there by itself. */
let covers: { at: number; by: Map<string, NonNullable<Spot["photo"]>> } | null = null;
async function pickedPhotos() {
  if (!dbConfigured()) return new Map() as NonNullable<typeof covers>["by"];
  if (covers && Date.now() - covers.at < 10000) return covers.by;
  const by: NonNullable<typeof covers>["by"] = new Map();
  try {
    for (const r of await sql()`select id, spot_id, name from spot_posts where cover = 'main' and not hidden and photo is not null`) by.set(r.spot_id as string, { src: `/api/posts/${r.id}/photo`, credit: r.name ? `Photo: ${r.name}` : "" });
  } catch {}
  covers = { at: Date.now(), by };
  return by;
}
export function forgetPhotos() {
  covers = null;
}

/** Everything the public can see. */
export async function publicSpots(): Promise<Spot[]> {
  const more = await approvedSpots();
  const ids = new Set(SPOTS.map((s) => s.id));
  const [photos, facing] = await Promise.all([pickedPhotos(), readFacing()]);
  return withChecks([...SPOTS, ...more.filter((s) => !ids.has(s.id))].map((s) => withFacing(photos.has(s.id) ? { ...s, photo: photos.get(s.id) } : s, facing)));
}

export async function findPublicSpot(id: string): Promise<Spot | undefined> {
  return (await publicSpots()).find((s) => s.id === id);
}

/** Private spots this phone can see: its own, and the ones in shared lists its person is in. */
export async function mySpots(): Promise<Spot[]> {
  return [...parseMine((await cookies()).get("mine")?.value).map(mineToSpot), ...(await withChecks(await listSpots()))];
}

export async function findSpot(id: string): Promise<Spot | undefined> {
  return /^(mine|list)-/.test(id) ? (await mySpots()).find((s) => s.id === id) : findPublicSpot(id);
}
