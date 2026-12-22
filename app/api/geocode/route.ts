import { NextResponse } from "next/server";
import { DAY, getJson } from "@/lib/net";

export const dynamic = "force-dynamic";

// Turns a town or ZIP into a rough home area. Only a rounded position is returned and kept.
export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 80);
  if (q.length < 3) return NextResponse.json({ error: "Type a town or ZIP code." }, { status: 400 });
  const hits = await getJson<{ lat: string; lon: string; display_name: string }[]>(
    `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=us&q=${encodeURIComponent(q)}`,
    30 * DAY,
  );
  const hit = hits?.[0];
  if (!hit) return NextResponse.json({ error: "Couldn't find that place. Try a town and state, or a ZIP code." }, { status: 404 });
  const place = hit.display_name.split(",").slice(0, 2).join(",").trim();
  return NextResponse.json({ lat: Math.round(Number(hit.lat) * 100) / 100, lon: Math.round(Number(hit.lon) * 100) / 100, place });
}
