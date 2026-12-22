import { NextResponse } from "next/server";
import { dbConfigured, ensureSchema, sql } from "@/lib/db";

export const dynamic = "force-dynamic";

type Body = { name?: string; notes?: string; suggestedBy?: string; lat?: number; lon?: number; parkLat?: number; parkLon?: number; deviceId?: string };

// Suggested spots go into a review list. Nothing is shown publicly until someone approves it.
export async function POST(req: Request) {
  if (!dbConfigured()) return NextResponse.json({ error: "Spots can't be saved on this build yet." }, { status: 503 });
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }
  const name = (body.name ?? "").trim().slice(0, 120);
  if (!name) return NextResponse.json({ error: "Give the spot a name first." }, { status: 400 });
  const at = (lat?: number, lon?: number) => (typeof lat === "number" && typeof lon === "number" && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : null);
  const view = at(body.lat, body.lon);
  const park = at(body.parkLat, body.parkLon);
  try {
    await ensureSchema();
    await sql()`insert into spot_suggestions (name, notes, suggested_by, lat, lon, park_lat, park_lon, device_id)
      values (${name}, ${(body.notes ?? "").trim().slice(0, 2000) || null}, ${(body.suggestedBy ?? "").trim().slice(0, 80) || null}, ${view?.lat ?? null}, ${view?.lon ?? null}, ${park?.lat ?? null}, ${park?.lon ?? null}, ${(body.deviceId ?? "").slice(0, 64) || null})`;
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Couldn't save that spot. Try again in a minute." }, { status: 500 });
  }
}
