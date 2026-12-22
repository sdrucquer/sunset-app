import { NextResponse } from "next/server";
import { dbConfigured, ensureSchema, sql } from "@/lib/db";
import { findPublicSpot } from "@/lib/allSpots";
import { isYmd, parseKind } from "@/lib/sun";

export const dynamic = "force-dynamic";

const RATINGS = ["dud", "good", "great", "unreal"];
const TIME = /^\d{1,2}:\d{2}$/;

type Body = { kind?: string; spotId?: string; date?: string; rating?: string; observedTime?: string; predictedTime?: string; deviceId?: string };

export async function POST(req: Request) {
  if (!dbConfigured()) {
    return NextResponse.json({ error: "Ratings can't be saved on this build yet." }, { status: 503 });
  }
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }
  if (!body.spotId || (!/^mine-[a-z0-9]{6,12}$/.test(body.spotId) && !(await findPublicSpot(body.spotId))) || !isYmd(body.date) || !RATINGS.includes(body.rating ?? "")) {
    return NextResponse.json({ error: "That rating was incomplete." }, { status: 400 });
  }
  const observed = body.observedTime && TIME.test(body.observedTime) ? body.observedTime : null;
  const predicted = body.predictedTime && TIME.test(body.predictedTime) ? body.predictedTime : null;
  const device = body.deviceId ? body.deviceId.slice(0, 64) : null;
  try {
    await ensureSchema();
    await sql()`
      insert into ratings (spot_id, sunset_date, kind, rating, observed_time, predicted_time, device_id)
      values (${body.spotId}, ${body.date}, ${parseKind(body.kind) ?? "sunset"}, ${body.rating as string}, ${observed}, ${predicted}, ${device})`;
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Couldn't save your rating. Try again in a minute." }, { status: 500 });
  }
}
