import { NextResponse } from "next/server";
import { dbConfigured, ensureSchema, sql } from "@/lib/db";
import { sendPush } from "@/lib/push";
import { nextReachable } from "@/lib/next";
import { clockAp, parseHome } from "@/lib/sun";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!dbConfigured()) {
    return NextResponse.json({ error: "Alerts aren't switched on for this build yet." }, { status: 503 });
  }
  let endpoint: string | undefined;
  try {
    endpoint = ((await req.json()) as { endpoint?: string }).endpoint;
  } catch {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }
  if (!endpoint) return NextResponse.json({ error: "Turn on alerts first." }, { status: 400 });
  try {
    await ensureSchema();
    const rows = await sql()`select endpoint, p256dh, auth, home_lat, home_lon from push_subscriptions where endpoint = ${endpoint}`;
    if (rows.length === 0) return NextResponse.json({ error: "Turn on alerts first." }, { status: 404 });
    const row = rows[0];
    const home = parseHome(row.home_lat != null && row.home_lon != null ? `${row.home_lat},${row.home_lon}` : undefined);
    const plan = (await nextReachable("sunset", home, 1, new Date())).plans.filter((p) => p.driveMin <= 60)[0];
    const delivered = await sendPush(
      { endpoint: row.endpoint as string, p256dh: row.p256dh as string, auth: row.auth as string },
      {
        title: "Test alert: it works",
        body: plan ? `Real alerts will read like this: leave by ${clockAp(plan.leave, plan.tz)} for ${plan.spot.name}. Two more picks inside.` : "Real alerts will tell you when to leave, and for where.",
        url: "/",
      },
    );
    if (!delivered) return NextResponse.json({ error: "This phone dropped its alert sign-up. Turn alerts on again." }, { status: 410 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "The test alert didn't send. Try again in a minute." }, { status: 500 });
  }
}
