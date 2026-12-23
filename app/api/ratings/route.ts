import { NextResponse } from "next/server";
import { findSpot } from "@/lib/allSpots";
import { dbConfigured, ensureSchema, sql } from "@/lib/db";
import type { Level } from "@/lib/forecast";
import { isYmd, parseKind, sunDay } from "@/lib/sun";

export const dynamic = "force-dynamic";

const LEVELS: Level[] = ["dud", "good", "great", "magic"];

type Body = { kind?: string; spotId?: string; date?: string; rating?: string; deviceId?: string };

// How one sunset or sunrise looked. One answer per phone; sending again replaces it.
export async function POST(req: Request) {
  if (!dbConfigured()) return NextResponse.json({ error: "Ratings can't be saved on this build yet." }, { status: 503 });
  const body = ((await req.json().catch(() => null)) ?? {}) as Body;
  const kind = parseKind(body.kind) ?? "sunset";
  const device = typeof body.deviceId === "string" ? body.deviceId.slice(0, 64) : "";
  // A shared list's spot is only found for people in that list.
  const spot = body.spotId ? await findSpot(body.spotId) : undefined;
  if (!spot || !device || !isYmd(body.date) || !LEVELS.includes(body.rating as Level)) return NextResponse.json({ error: "That rating was incomplete." }, { status: 400 });
  // Before it happens there's nothing to rate.
  if (new Date() < new Date(sunDay(spot.view, kind, body.date).time.getTime() - 60 * 60000)) return NextResponse.json({ error: "That one hasn't happened yet." }, { status: 400 });
  try {
    await ensureSchema();
    const q = sql();
    const [out] = await q`select said from outings where device_id = ${device} and date = ${body.date} and kind = ${kind} and spot_id = ${spot.id}`;
    const said = (out?.said as Level | null) ?? null;
    await q`delete from ratings where device_id = ${device} and spot_id = ${spot.id} and sunset_date = ${body.date} and kind = ${kind}`;
    await q`insert into ratings (spot_id, sunset_date, kind, rating, said, device_id) values (${spot.id}, ${body.date}, ${kind}, ${body.rating as string}, ${said}, ${device})`;
    return NextResponse.json({ ok: true, said });
  } catch {
    return NextResponse.json({ error: "Couldn't save your rating. Try again in a minute." }, { status: 500 });
  }
}
