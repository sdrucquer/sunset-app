import { NextResponse } from "next/server";
import { findPublicSpot } from "@/lib/allSpots";
import { dbConfigured, ensureSchema, sql } from "@/lib/db";
import { forgetFacing, isGood } from "@/lib/facing";

export const dynamic = "force-dynamic";

// Good for sunset, sunrise or both? One answer per phone for each public spot.
export async function POST(req: Request) {
  if (!dbConfigured()) return NextResponse.json({ error: "That can't be saved on this build yet." }, { status: 503 });
  const b = ((await req.json().catch(() => null)) ?? {}) as { spot?: unknown; good?: unknown; device?: unknown };
  const device = typeof b.device === "string" ? b.device.slice(0, 64) : "";
  if (!isGood(b.good) || !device || typeof b.spot !== "string" || !(await findPublicSpot(b.spot))) return NextResponse.json({ error: "That didn't come through." }, { status: 400 });
  try {
    await ensureSchema();
    await sql()`insert into facing_votes (spot_id, device_id, good) values (${b.spot}, ${device}, ${b.good}) on conflict (spot_id, device_id) do update set good = excluded.good, created_at = now()`;
    forgetFacing();
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "That didn't save. Try again in a minute." }, { status: 500 });
  }
}
