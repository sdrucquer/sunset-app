import { NextResponse } from "next/server";
import { me } from "@/lib/people";
import { dbConfigured, ensureSchema, sql } from "@/lib/db";

export const dynamic = "force-dynamic";

type Body = {
  subscription?: { endpoint?: string; keys?: { p256dh?: string; auth?: string } };
  home?: { lat?: number; lon?: number };
  minQuality?: string;
  sunrise?: boolean;
};

const QUALITIES = ["any", "average", "great"];

export async function POST(req: Request) {
  if (!dbConfigured()) {
    return NextResponse.json({ error: "Alerts aren't switched on for this build yet." }, { status: 503 });
  }
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }
  const endpoint = body.subscription?.endpoint;
  const p256dh = body.subscription?.keys?.p256dh;
  const auth = body.subscription?.keys?.auth;
  if (!endpoint || !p256dh || !auth || !endpoint.startsWith("https://") || endpoint.length > 2000) {
    return NextResponse.json({ error: "That alert sign-up was incomplete." }, { status: 400 });
  }
  const lat = Number(body.home?.lat);
  const lon = Number(body.home?.lon);
  const hasHome = Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
  // The home area is kept rounded to about a kilometre. It is never an exact address.
  const homeLat = hasHome ? Math.round(lat * 100) / 100 : null;
  const homeLon = hasHome ? Math.round(lon * 100) / 100 : null;
  const minQuality = QUALITIES.includes(body.minQuality ?? "") ? (body.minQuality as string) : "average";
  try {
    await ensureSchema();
    // If this phone has a name, its plans' alerts come here too.
    const who = await me();
    await sql()`
      insert into push_subscriptions (endpoint, p256dh, auth, home_lat, home_lon, min_quality, sunrise, person_id)
      values (${endpoint}, ${p256dh}, ${auth}, ${homeLat}, ${homeLon}, ${minQuality}, ${body.sunrise === true}, ${who?.id ?? null})
      on conflict (endpoint) do update set
        p256dh = excluded.p256dh,
        auth = excluded.auth,
        home_lat = coalesce(excluded.home_lat, push_subscriptions.home_lat),
        home_lon = coalesce(excluded.home_lon, push_subscriptions.home_lon),
        min_quality = excluded.min_quality,
        sunrise = excluded.sunrise,
        person_id = coalesce(excluded.person_id, push_subscriptions.person_id),
        updated_at = now()`;
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Couldn't save your alert sign-up. Try again in a minute." }, { status: 500 });
  }
}
