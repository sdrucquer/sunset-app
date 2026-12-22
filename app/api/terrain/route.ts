import { NextResponse } from "next/server";
import { CANDIDATES } from "@/lib/candidates";
import { DEFAULT_HOME } from "@/lib/constants";
import { getSpot } from "@/lib/spots";
import { surveyAndKeep } from "@/lib/terrain";
import { driveMinutes, walkMinutes } from "@/lib/travel";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

// The saved ground survey for one of our public spots, for checking it and for
// refreshing lib/terrain.json when a pin moves.
export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const spot = getSpot(params.get("spot") ?? "") ?? CANDIDATES.find((c) => c.spot.id === params.get("spot"))?.spot;
  const side = params.get("side") === "east" ? "east" : "west";
  if (!spot) return NextResponse.json({ error: "No such spot." }, { status: 404 });
  const terrain = await surveyAndKeep(spot.view, side);
  const walk = await walkMinutes(spot.park, spot.view, 1);
  const drive = await driveMinutes(DEFAULT_HOME, spot.park);
  return NextResponse.json({ spot: spot.id, terrain, walk, drive }, { status: terrain ? 200 : 503 });
}
