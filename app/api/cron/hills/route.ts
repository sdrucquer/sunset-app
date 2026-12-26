import { NextResponse } from "next/server";
import { publicSpots } from "@/lib/allSpots";
import { CANDIDATES } from "@/lib/candidates";
import { dbConfigured, ensureSchema } from "@/lib/db";
import { missingHills } from "@/lib/hills";
import { loadTerrain, surveyAndKeep } from "@/lib/terrain";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

// Runs every half hour (see vercel.json) and measures the hills for any spot still missing them,
// so nobody has to remember to. One at a time: a survey is 17 of the elevation service's 1,000
// free requests a day, and it allows one a second.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "Not allowed." }, { status: 401 });
  if (!dbConfigured()) return NextResponse.json({ ok: true, skipped: "no database" });
  await ensureSchema();
  const waiting = CANDIDATES.filter((c) => c.verdict !== "skip").map((c) => c.spot);
  const [next] = await missingHills([...(await publicSpots()), ...waiting], async (s, side) => Boolean(await loadTerrain(s.view, side)), 1);
  if (!next) return NextResponse.json({ ok: true, done: "all measured" });
  const t = await surveyAndKeep(next.spot.view, next.side);
  return NextResponse.json({ ok: Boolean(t), spot: next.spot.id, side: next.side });
}
