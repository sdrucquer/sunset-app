import { NextResponse } from "next/server";
import { getSpot } from "@/lib/spots";
import { surveyAndKeep } from "@/lib/terrain";
import { walkMinutes } from "@/lib/travel";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

// The saved ground survey for one of our public spots, for checking it and for
// refreshing lib/terrain.json when a pin moves.
export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const spot = getSpot(params.get("spot") ?? "");
  const side = params.get("side") === "east" ? "east" : "west";
  if (!spot) return NextResponse.json({ error: "No such spot." }, { status: 404 });
  const terrain = await surveyAndKeep(spot.view, side);
  const walk = await walkMinutes(spot.park, spot.view, 1);
  return NextResponse.json({ spot: spot.id, terrain, walk }, { status: terrain ? 200 : 503 });
}
