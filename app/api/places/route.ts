import { NextResponse } from "next/server";
import { namesSpain } from "@/lib/areas";
import { DAY, getJson } from "@/lib/net";
import { pinFrom } from "@/lib/pins";

export const dynamic = "force-dynamic";

type Hit = { lat: string; lon: string; name?: string; display_name: string };

// Finds a place for the add-a-spot map: a name, an address, coordinates, or a Google or Apple Maps link.
export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 600);
  if (q.length < 3) return NextResponse.json({ error: "Type a place, or paste a maps link." }, { status: 400 });
  const direct = pinFrom(q);
  if (direct) return NextResponse.json({ places: [{ ...direct, name: "Pasted location", where: "" }] });

  const link = q.match(/https:\/\/\S+/)?.[0];
  if (link) {
    // Phones share short links. Follow only Google's own, and only read where they point.
    const short = link.match(/^https:\/\/maps\.app\.goo\.gl\/[A-Za-z0-9_-]+/)?.[0];
    if (short) {
      const res = await fetch(short, { redirect: "manual", signal: AbortSignal.timeout(6000) }).catch(() => null);
      const pin = pinFrom(res?.headers.get("location") ?? "");
      if (pin) return NextResponse.json({ places: [{ ...pin, name: "Pasted location", where: "" }] });
    }
    return NextResponse.json({ error: "That link doesn't say where it is. Search for the name instead, then move the map." }, { status: 404 });
  }

  const base = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=us,es&q=${encodeURIComponent(q)}`;
  const near = namesSpain(q) ? null : await getJson<Hit[]>(`${base}&viewbox=-77.6,41.3,-74.4,39.3&bounded=1`, DAY);
  const hits = near?.length ? near : await getJson<Hit[]>(base, DAY);
  if (!hits?.length) return NextResponse.json({ error: "Couldn't find that. Try a nearby town, then move the map." }, { status: 404 });
  return NextResponse.json({
    places: hits.map((h) => {
      const parts = h.display_name.split(",").map((s) => s.trim());
      return { lat: Number(h.lat), lon: Number(h.lon), name: h.name || parts[0], where: parts.filter((p) => p !== h.name && p !== "United States").slice(0, 3).join(", ") };
    }),
  });
}
