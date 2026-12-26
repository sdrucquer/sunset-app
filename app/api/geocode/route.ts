import { NextResponse } from "next/server";
import { namesAnotherState, namesSpain } from "@/lib/areas";
import { DAY, getJson } from "@/lib/net";

export const dynamic = "force-dynamic";

type Hit = { lat: string; lon: string; display_name: string; address?: Record<string, string> };

// Turns an address, town or ZIP into a rough home area. Only a rounded position is returned and kept.
// Results inside the test area (south-east Pennsylvania) are preferred, because many street names repeat across the country,
// unless another state is named.
export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 100);
  if (q.length < 3) return NextResponse.json({ error: "Type an address, town or ZIP code." }, { status: 400 });
  const base = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=us,es&addressdetails=1&q=${encodeURIComponent(q)}`;
  const local = namesAnotherState(q) || namesSpain(q) ? null : await getJson<Hit[]>(`${base}&viewbox=-77.6,41.3,-74.4,39.3&bounded=1`, 30 * DAY);
  const hit = local?.[0] ?? (await getJson<Hit[]>(base, 30 * DAY))?.[0];
  if (!hit) return NextResponse.json({ error: "Couldn't find that place. Try a town and state, or a ZIP code." }, { status: 404 });
  const a = hit.address ?? {};
  const town = a.city ?? a.town ?? a.village ?? a.hamlet ?? a.municipality ?? a.county ?? "";
  const place = [town, a.country_code === "us" ? a.state : a.country].filter(Boolean).join(", ") || hit.display_name.split(",").slice(0, 2).join(",").trim();
  return NextResponse.json({ lat: Math.round(Number(hit.lat) * 100) / 100, lon: Math.round(Number(hit.lon) * 100) / 100, place });
}
