import { NextResponse } from "next/server";
import { findSpot, forgetSightings } from "@/lib/allSpots";
import { MAX_OFF } from "@/lib/checks";
import { dbConfigured, ensureSchema, sql } from "@/lib/db";
import { readHome, readPace } from "@/lib/home";
import { planFor } from "@/lib/plan";
import { zoneFor } from "@/lib/zone";
import { clockAp, sunDay, todayYmd } from "@/lib/sun";

export const dynamic = "force-dynamic";
export const maxDuration = 30;
const no = (error: string, status = 400) => NextResponse.json({ error }, { status });

// Someone saw the sun go at a spot. Says how close we were, and keeps it so the next times are better.
export async function POST(req: Request) {
  const b = ((await req.json().catch(() => null)) ?? {}) as { spot?: unknown; at?: unknown; device?: unknown };
  const at = new Date(typeof b.at === "string" ? b.at : NaN);
  if (Number.isNaN(at.getTime()) || Math.abs(Date.now() - at.getTime()) > 24 * 3600000) return no("That time didn't come through. Try again.");
  const spot = typeof b.spot === "string" ? await findSpot(b.spot) : undefined;
  if (!spot) return no("Pick the spot you're at.");
  const date = todayYmd(at, zoneFor(spot.view));
  const day = sunDay(spot.view, "sunset", date);
  const lost = Math.round(((day.time.getTime() - at.getTime()) / 60000) * 10) / 10;
  if (lost > 120 || lost < -20) return no("That's a long way from today's sunset. Tap it as the sun goes.");
  const [home, pace] = await Promise.all([readHome(), readPace()]);
  const before = await planFor(spot, day, home, pace);
  const off = Math.round((at.getTime() - before.ridge.getTime()) / 60000);
  // "Just me" spots keep their own sightings on the phone.
  if (!spot.id.startsWith("mine-")) {
    if (!dbConfigured()) return no("That can't be saved on this build yet.", 503);
    try {
      await ensureSchema();
      const device = typeof b.device === "string" && b.device ? b.device.slice(0, 64) : "unknown";
      await sql()`insert into sun_checks (spot_id, kind, date, lost_min, device_id) values (${spot.id}, 'sunset', ${date}, ${lost}, ${device}) on conflict (spot_id, kind, date, device_id) do update set lost_min = excluded.lost_min, created_at = now()`;
      forgetSightings();
    } catch {
      return no("Couldn't save that. Try again in a minute.", 500);
    }
  }
  return NextResponse.json({ ok: true, date, lost, off, said: clockAp(before.ridge, day.tz), saw: clockAp(at, day.tz), used: Math.abs(off) <= MAX_OFF });
}
