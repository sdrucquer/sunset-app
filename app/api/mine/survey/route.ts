import { after, NextResponse } from "next/server";
import { cleanMine } from "@/lib/mine";
import { loadTerrain, surveyAndKeep } from "@/lib/terrain";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

// Measures the hills around a private spot after answering, so nobody waits on it and it
// finishes even if the app is closed. Only their shape is kept, under a scrambled name, never the location.
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { spot?: unknown } | null;
  const spot = cleanMine([body?.spot])[0];
  if (!spot) return NextResponse.json({ error: "Set the pin first." }, { status: 400 });
  // The elevation data covers the United States.
  if (spot.v[0] < 18 || spot.v[0] > 72 || spot.v[1] > -60) return NextResponse.json({ error: "We can only check hills in the US so far." }, { status: 400 });
  const at = { lat: spot.v[0], lon: spot.v[1] };
  after(async () => {
    for (const side of ["west", "east"] as const) if (!(await loadTerrain(at, side, true))) await surveyAndKeep(at, side, true).catch(() => null);
  });
  return NextResponse.json({ ok: true }, { status: 202 });
}
