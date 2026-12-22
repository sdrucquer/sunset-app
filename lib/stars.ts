import { dbConfigured, ensureSchema, sql } from "./db";

export type Stars = { avg: number; count: number };

/** What people think of each place, 1 to 5. Separate from how good the sky was on one night. */
let kept: { at: number; by: Map<string, Stars> } | null = null;
export async function readStars(): Promise<Map<string, Stars>> {
  if (!dbConfigured()) return new Map();
  if (kept && Date.now() - kept.at < 10000) return kept.by;
  let by = new Map<string, Stars>();
  try {
    by = new Map((await sql()`select spot_id, avg(stars)::float as avg, count(*)::int as n from place_stars group by spot_id`).map((r) => [r.spot_id as string, { avg: Math.round(Number(r.avg) * 10) / 10, count: Number(r.n) }]));
  } catch {
    // The table is made on first use.
    await ensureSchema().catch(() => {});
  }
  kept = { at: Date.now(), by };
  return by;
}
export function forgetStars() {
  kept = null;
}
