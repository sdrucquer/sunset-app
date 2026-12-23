import { NextResponse } from "next/server";
import { dbConfigured, ensureSchema, sql } from "@/lib/db";
import { levelFor } from "@/lib/forecast";
import { loadSpotPlan, rateSpot } from "@/lib/next";
import { askAt } from "@/lib/outings";
import { daysBetween, isYmd, parseKind, todayYmd } from "@/lib/sun";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// "I'm going", so the phone can be asked how it was. Keeps the spot's id and never where it is.
export async function POST(req: Request) {
  if (!dbConfigured()) return NextResponse.json({ ok: true });
  const b = ((await req.json().catch(() => null)) ?? {}) as { do?: string; id?: unknown; date?: string; kind?: string; device?: unknown; endpoint?: unknown };
  const kind = parseKind(b.kind);
  const device = typeof b.device === "string" ? b.device.slice(0, 64) : "";
  const endpoint = typeof b.endpoint === "string" && b.endpoint.length < 1000 ? b.endpoint : null;
  if (!kind || !device || !isYmd(b.date) || Math.abs(daysBetween(todayYmd(), b.date)) > 8) return NextResponse.json({ error: "Nothing to do." }, { status: 400 });
  try {
    await ensureSchema();
    const q = sql();
    if (b.do === "done") {
      await q`update outings set asked = true where date = ${b.date} and kind = ${kind} and (device_id = ${device} or endpoint = ${endpoint})`;
      return NextResponse.json({ ok: true });
    }
    const now = new Date();
    const data = typeof b.id === "string" ? await loadSpotPlan(b.id, { k: kind, d: b.date }, now) : null;
    if (!data) return NextResponse.json({ error: "We don't know that spot." }, { status: 404 });
    // What we called it, to compare with what they saw. Once it has happened there's nothing left to forecast.
    const rating = now < data.day.time ? await rateSpot(data.plan, data.day, now).catch(() => null) : null;
    const said = rating ? levelFor(rating.score).level : null;
    await q`insert into outings (device_id, date, kind, spot_id, endpoint, ask_at, said) values (${device}, ${b.date}, ${kind}, ${data.spot.id}, ${endpoint}, ${askAt(data.plan).toISOString()}, ${said})
      on conflict (device_id, date, kind) do update set spot_id = excluded.spot_id, endpoint = coalesce(excluded.endpoint, outings.endpoint), ask_at = excluded.ask_at,
        said = case when outings.spot_id = excluded.spot_id then coalesce(excluded.said, outings.said) else excluded.said end`;
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Couldn't save that." }, { status: 500 });
  }
}
