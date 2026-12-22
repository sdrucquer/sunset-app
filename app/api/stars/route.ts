import { NextResponse } from "next/server";
import { findSpot } from "@/lib/allSpots";
import { dbConfigured, ensureSchema, sql } from "@/lib/db";
import { forgetStars } from "@/lib/stars";

export const dynamic = "force-dynamic";
const no = (error: string, status = 400) => NextResponse.json({ error }, { status });

// One rating per phone for each place. Tapping again changes it.
export async function POST(req: Request) {
  if (!dbConfigured()) return no("Ratings can't be saved on this build yet.", 503);
  const b = ((await req.json().catch(() => null)) ?? {}) as { spot?: unknown; stars?: unknown; device?: unknown };
  const spot = String(b.spot ?? "");
  const stars = Number(b.stars);
  const device = typeof b.device === "string" ? b.device.slice(0, 64) : "";
  if (!Number.isInteger(stars) || stars < 1 || stars > 5 || !device) return no("Pick 1 to 5 stars.");
  // "Just me" spots stay on the phone, and a list's spot is only found for people in it.
  if (spot.startsWith("mine-") || !(await findSpot(spot))) return no("We don't know that spot.", 404);
  try {
    await ensureSchema();
    await sql()`insert into place_stars (spot_id, device_id, stars) values (${spot}, ${device}, ${stars}) on conflict (spot_id, device_id) do update set stars = excluded.stars, created_at = now()`;
    const [r] = await sql()`select avg(stars)::float as avg, count(*)::int as n from place_stars where spot_id = ${spot}`;
    forgetStars();
    return NextResponse.json({ ok: true, avg: Math.round(Number(r.avg) * 10) / 10, count: Number(r.n) });
  } catch {
    return no("That didn't save. Try again in a minute.", 500);
  }
}
