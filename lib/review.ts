import { approvedSpots, publicSpots } from "./allSpots";
import { CANDIDATES, type Candidate } from "./candidates";
import { goodOf, readFacing, type Good, type Votes } from "./facing";
import { ensureSchema, sql } from "./db";
import { horizonFrom, sunEdge, type Side } from "./horizon";
import type { Spot } from "./spots";
import { dayLabel, sunDay } from "./sun";
import { loadTerrain } from "./terrain";

export type Suggestion = { id: string; name: string; notes: string | null; by: string | null; view: { lat: number; lon: number } | null; park: { lat: number; lon: number } | null };

export type NewPhoto = { id: string; spot: string; by: string | null };

export type Asked = { id: string; name: string; now: Good; votes: Votes; note: string };
export type Call = { id: string; when: string; spot: string; kind: string; said: string | null; saw: string };

export async function readReview() {
  await ensureSchema();
  const q = sql();
  const [rows, marks, live, shots] = await Promise.all([q`select id, name, notes, suggested_by, lat, lon, park_lat, park_lon from spot_suggestions where status = 'new' order by created_at limit 50`, q`select id, status from candidate_status`, approvedSpots(true), q`select id, spot_id, name from spot_posts where photo is not null and not hidden and cover is null and spot_id not like 'list-%' order by created_at desc limit 40`]);
  const done = new Map(marks.map((m) => [m.id as string, m.status as string]));
  const pin = (lat: unknown, lon: unknown) => (lat != null && lon != null ? { lat: lat as number, lon: lon as number } : null);
  const suggestions: Suggestion[] = rows.map((r) => ({ id: String(r.id), name: r.name as string, notes: r.notes as string | null, by: r.suggested_by as string | null, view: pin(r.lat, r.lon), park: pin(r.park_lat, r.park_lon) }));
  const waiting = CANDIDATES.filter((c) => !done.has(c.spot.id));
  const names = new Map((await publicSpots()).map((s) => [s.id, s.name]));
  const photos: NewPhoto[] = shots.map((r) => ({ id: String(r.id), spot: names.get(r.spot_id as string) ?? "A spot that was taken out", by: r.name as string | null }));
  const facing = await readFacing();
  // Spots where most people disagree with what the app says, and nobody has settled it since.
  const asked: Asked[] = (await publicSpots()).flatMap((s) => {
    const v = facing.votes.get(s.id);
    if (!v) return [];
    const n = v.s + v.r + v.b;
    const most = (["s", "r", "b"] as const).reduce((a, b) => (v[b] > v[a] ? b : a));
    return most !== goodOf(s) && n > (facing.set.get(s.id)?.seen ?? 0) ? [{ id: s.id, name: s.name, now: goodOf(s), votes: v, note: s.sunrise.note }] : [];
  });
  const calls: Call[] = (await q`select id, sunset_date::text as d, kind, spot_id, rating, said from ratings order by created_at desc limit 30`).map((r) => ({ id: String(r.id), when: dayLabel(r.d as string), spot: names.get(r.spot_id as string) ?? "A private spot", kind: r.kind as string, said: r.said as string | null, saw: r.rating === "unreal" ? "magic" : (r.rating as string) }));
  return { suggestions, waiting, live, photos, asked, calls };
}

/** Minutes of sun the hills take through the year, one side. Null until the hills are checked. */
export async function sunLost(spot: Pick<Spot, "view" | "trees">, side: Side): Promise<{ winter: number; spring: number; summer: number } | null> {
  const t = await loadTerrain(spot.view, side);
  if (!t) return null;
  const h = horizonFrom(t, spot.trees);
  const kind = side === "west" ? "sunset" : "sunrise";
  const on = (d: string) => sunEdge(h, spot.view, sunDay(spot.view, kind, d).time, kind).minutesLost;
  return { winter: on("2026-12-21"), spring: on("2027-03-20"), summer: on("2027-06-21") };
}

export function suggestionToSpot(s: Suggestion, edit: { name: string; blurb: string; open: boolean; hike: boolean }): Spot {
  const view = s.view!;
  const park = s.park ?? view;
  return {
    id: `s${s.id}-${edit.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40)}`,
    name: edit.name,
    town: "",
    tag: "",
    blurb: edit.blurb,
    park,
    view,
    coordSource: `Pins placed by ${s.by ?? "someone using the app"}.`,
    parkAt: "the parking pin",
    walkWord: edit.hike ? "hike" : "walk",
    fallbackHikeMin: 5,
    fallbackEarlyMin: 10,
    trees: { heightM: 20, clearM: 400 },
    sunrise: { ok: false, note: "Not checked for sunrise yet" },
    access: edit.open ? "Open at sunset" : "Hours not confirmed yet",
    accessOk: edit.open,
    accessSource: "Checked when it was approved",
    facts: [],
    mapsQuery: `${park.lat},${park.lon}`,
  };
}

export type { Candidate };
