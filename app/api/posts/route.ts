import { NextResponse } from "next/server";
import { dbConfigured, ensureSchema, sql } from "@/lib/db";
import { POST_WORDS } from "@/lib/posts";
import { cleanName } from "@/lib/share";
import { findSpot } from "@/lib/allSpots";

export const dynamic = "force-dynamic";

const MAX_PHOTO = 1_400_000; // characters of base64, about 1 MB
const PER_DAY = 20;

type Body = { spotId?: string; rating?: string; words?: string; name?: string; photo?: string; deviceId?: string };

export async function POST(req: Request) {
  if (!dbConfigured()) return NextResponse.json({ error: "Photos and reviews can't be saved on this build yet." }, { status: 503 });
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }
  // A shared list's spot is only found for people in that list. "Just me" photos never come here.
  if (!body.spotId || body.spotId.startsWith("mine-") || !(await findSpot(body.spotId))) return NextResponse.json({ error: "We don't know that spot." }, { status: 400 });
  const rating = body.rating && body.rating in POST_WORDS ? body.rating : null;
  const words = typeof body.words === "string" ? body.words.trim().slice(0, 500) || null : null;
  // Only a JPEG our own form made: it is redrawn on the phone first, which drops the location stored in the original.
  const photo = typeof body.photo === "string" && /^\/9j\/[A-Za-z0-9+/]+=*$/.test(body.photo) ? body.photo : null;
  if (body.photo && !photo) return NextResponse.json({ error: "That photo didn't come through. Try another." }, { status: 400 });
  if (photo && photo.length > MAX_PHOTO) return NextResponse.json({ error: "That photo is too big." }, { status: 413 });
  if (!rating && !words && !photo) return NextResponse.json({ error: "Add a photo, a rating or a few words first." }, { status: 400 });
  const device = typeof body.deviceId === "string" ? body.deviceId.slice(0, 64) : "";
  try {
    await ensureSchema();
    const q = sql();
    const [{ n }] = await q`select count(*)::int as n from spot_posts where device_id = ${device} and created_at > now() - interval '1 day'`;
    if ((n as number) >= PER_DAY) return NextResponse.json({ error: "That's plenty for one day. Come back tomorrow." }, { status: 429 });
    await q`insert into spot_posts (spot_id, rating, words, name, photo, device_id) values (${body.spotId}, ${rating}, ${words}, ${cleanName(body.name) || null}, ${photo}, ${device})`;
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Couldn't save that. Try again in a minute." }, { status: 500 });
  }
}
