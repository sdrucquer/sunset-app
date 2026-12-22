import { after, NextResponse } from "next/server";
import { findSpot } from "@/lib/allSpots";
import { loadTerrain, surveyAndKeep } from "@/lib/terrain";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

// Measures the hills around a private spot after answering, so nobody waits on it and it
// finishes even if the app is closed. Only their shape is kept, under a scrambled name, never the location.
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { id?: unknown } | null;
  // Only spots this phone can already see: its own, or ones in a shared list.
  const spot = typeof body?.id === "string" ? await findSpot(body.id) : undefined;
  if (!spot?.private) return NextResponse.json({ error: "That spot isn't on this phone." }, { status: 404 });
  const at = spot.view;
  // The elevation data covers the United States.
  if (at.lat < 18 || at.lat > 72 || at.lon > -60) return NextResponse.json({ error: "We can only check hills in the US so far." }, { status: 400 });
  after(async () => {
    for (const side of ["west", "east"] as const) if (!(await loadTerrain(at, side, true))) await surveyAndKeep(at, side, true).catch(() => null);
  });
  return NextResponse.json({ ok: true }, { status: 202 });
}
