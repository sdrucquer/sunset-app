import { NextResponse } from "next/server";
import { dbConfigured, ensureSchema, sql } from "@/lib/db";
import { getForecast, type Level } from "@/lib/forecast";
import { sendPush } from "@/lib/push";
import { addDays, clockAp, parseHome, sunDay, todayYmd } from "@/lib/sun";
import { zoneFor } from "@/lib/zone";
import { plansFor, rateSpot } from "@/lib/next";
import { choosePicks } from "@/lib/picks";
import { afterAlerts } from "@/lib/afterAlerts";
import { planAlerts } from "@/lib/planAlerts";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

// Runs every five minutes (see vercel.json). For each phone signed up for alerts it
// works out tonight's first pick and sends one alert about 30 minutes before the
// time to leave, if the forecast is good enough for that person's setting.
const RANK: Record<Level, number> = { dud: 0, good: 1, great: 2, magic: 3 };
const NEEDED: Record<string, number> = { any: 0, average: 1, great: 2 };
const LEAD_MIN = 30;
const WINDOW_MIN = 6;

export async function GET(req: Request) {
  // Vercel sends this header on scheduled runs when CRON_SECRET is set.
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "Not allowed." }, { status: 401 });
  if (!dbConfigured()) return NextResponse.json({ ok: true, skipped: "no database" });
  await ensureSchema();
  const q = sql();
  const subs = await q`select endpoint, p256dh, auth, home_lat, home_lon, min_quality, sunrise from push_subscriptions`;
  const now = new Date();
  const byHome = new Map<string, Awaited<ReturnType<typeof work>>>();

  async function work(homeKey: string) {
    const home = parseHome(homeKey);
    const sun = sunDay(home, "sunset", todayYmd(now, zoneFor(home)));
    if (now > sun.time) return null;
    const forecast = await getForecast(home, sun, now);
    // The same first pick the app would show on this phone.
    const plans = await plansFor(sun, home);
    const ratings = Object.fromEntries(await Promise.all(plans.map(async (p) => [p.spot.id, await rateSpot(p, sun, now)] as const)));
    const plan = choosePicks(plans, ratings, now)[0]?.plan;
    if (!plan) return null;
    if (forecast) {
      await q`insert into forecast_log (sunset_date, home_lat, home_lon, score, level, factors)
        values (${sun.date}, ${home.lat}, ${home.lon}, ${forecast.score}, ${forecast.level}, ${JSON.stringify({ ours: forecast.ours, sunsethue: forecast.sunsethue, factors: forecast.factors })})
        on conflict (sunset_date, home_lat, home_lon) do update set score = excluded.score, level = excluded.level, factors = excluded.factors, logged_at = now()`;
    }
    return { sun, forecast, plan };
  }

  const plans = await planAlerts(now).catch((e) => (console.error("plan alerts", e), { sent: 0, busy: new Set<string>() }));
  let sent = plans.sent + (await afterAlerts(now).catch((e) => (console.error("after alerts", e), 0)));
  const homeOf = (s: (typeof subs)[number]) => (s.home_lat != null && s.home_lon != null ? `${s.home_lat},${s.home_lon}` : "");
  const hourAt = (s: (typeof subs)[number]) => Number(new Intl.DateTimeFormat("en-US", { timeZone: zoneFor(parseHome(homeOf(s))), hour: "numeric", hourCycle: "h23" }).format(now));
  // Everyday sunset alerts only matter from midday. Anyone with a plan tonight gets that plan's alert instead.
  for (const s of subs.filter((x) => hourAt(x) >= 12 && !plans.busy.has(x.endpoint as string))) {
    const homeKey = homeOf(s);
    if (!byHome.has(homeKey)) byHome.set(homeKey, await work(homeKey));
    const t = byHome.get(homeKey);
    if (!t || !t.forecast) continue;
    const minutesToLeave = (t.plan.leave.getTime() - now.getTime()) / 60000;
    if (minutesToLeave > LEAD_MIN || minutesToLeave <= LEAD_MIN - WINDOW_MIN) continue;
    if (RANK[t.forecast.level] < (NEEDED[s.min_quality as string] ?? 1)) continue;
    const claimed = await q`insert into alerts_sent (endpoint, sunset_date, spot_id, level) values (${s.endpoint}, ${t.sun.date}, ${t.plan.spot.id}, ${t.forecast.level}) on conflict do nothing returning endpoint`;
    if (claimed.length === 0) continue;
    const ok = await sendPush(
      { endpoint: s.endpoint as string, p256dh: s.p256dh as string, auth: s.auth as string },
      { title: `Sunset tonight: ${t.forecast.word}`, body: `${t.forecast.headline} Leave by ${t.plan.leaveStr} for ${t.plan.spot.name}. Two more picks inside.`, url: "/?k=sunset" },
    ).catch(() => false);
    if (ok) sent++;
  }

  // Sunrises, for people who asked: one message around eight the evening before.
  {
    for (const s of subs.filter((x) => x.sunrise && hourAt(x) === 20)) {
      const home = parseHome(homeOf(s));
      const day = sunDay(home, "sunrise", addDays(todayYmd(now, zoneFor(home)), 1));
      const forecast = await getForecast(home, day, now);
      if (!forecast || RANK[forecast.level] < (NEEDED[s.min_quality as string] ?? 1)) continue;
      const claimed = await q`insert into sunrise_alerts_sent (endpoint, sunrise_date) values (${s.endpoint}, ${day.date}) on conflict do nothing returning endpoint`;
      if (claimed.length === 0) continue;
      const plan = choosePicks(await plansFor(day, home), {}, now)[0]?.plan;
      if (!plan) continue;
      const ok = await sendPush(
        { endpoint: s.endpoint as string, p256dh: s.p256dh as string, auth: s.auth as string },
        { title: `Sunrise tomorrow: ${forecast.word}`, body: `${forecast.sentence} Leave by ${clockAp(plan.leave, plan.tz)} for ${plan.spot.name}.`, url: `/?k=sunrise&d=${day.date}` },
      ).catch(() => false);
      if (ok) sent++;
    }
  }
  return NextResponse.json({ ok: true, phones: subs.length, sent });
}
