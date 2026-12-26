import { cookies } from "next/headers";
import { getForecast, hintFor, levelFor, type Forecast } from "./forecast";
import { readHome, readPace } from "./home";
import { planFor, type Plan } from "./plan";
import { findSpot, mySpots, publicSpots } from "./allSpots";
import { around } from "./areas";
import { choosePicks } from "./picks";
import { kindFor, type Spot } from "./spots";
import { driveMinutes, primeDrives } from "./travel";
import { addDays, daysBetween, isYmd, parseKind, sunDay, todayYmd, type Home, type Kind, type SunDay } from "./sun";

export type When = { k?: string; d?: string };

/** Sunset unless the link says otherwise, or the person last chose sunrise on this phone. */
export async function readKind(k?: string): Promise<Kind> {
  return parseKind(k) ?? parseKind((await cookies()).get("kind")?.value) ?? "sunset";
}

/** Spots worth offering from here: for sunrise, only ones that can be reached that early. */
export const spotsFor = async (kind: Kind, home: Home) => around(home, await publicSpots()).filter((s) => (kind === "sunset" ? s.sunset !== false : s.sunrise.ok));

/** Spots nearby that aren't offered for this end of the day, nearest first, so the list can say why instead of hiding them. */
export async function notFor(kind: Kind, home: Home): Promise<{ spot: Spot; driveMin: number }[]> {
  const all = [...around(home, await publicSpots()), ...(await mySpots())];
  const left = all.filter((s) => (kind === "sunset" ? s.sunset === false : !s.sunrise.ok));
  await primeDrives(home, left.filter((s) => !s.private).map((s) => s.park));
  const out = await Promise.all(left.map(async (spot) => ({ spot, driveMin: (await driveMinutes(home, spot.park, spot.private)).minutes })));
  return out.sort((a, b) => a.driveMin - b.driveMin);
}

/** Plans for every public spot, plus this phone's private ones when asked. */
export async function plansFor(day: SunDay, home: Home, pace = 1, withMine = false): Promise<Plan[]> {
  const spots = await spotsFor(day.kind, home);
  await primeDrives(home, spots.map((s) => s.park));
  return Promise.all([...spots, ...(withMine ? (await mySpots()).filter((s) => (day.kind === "sunset" ? s.sunset !== false : s.sunrise.ok)) : [])].map((s) => planFor(s, day, home, pace)));
}

/**
 * The next sunset or sunrise that can still be reached: today's while there is
 * time to leave for at least one spot, otherwise tomorrow's.
 */
export async function nextReachable(kind: Kind, home: Home, pace: number, now: Date, withMine = false) {
  const today = sunDay(home, kind, todayYmd(now));
  const plans = await plansFor(today, home, pace, withMine);
  // An area may have nothing for sunrise yet. Then the day turns over with the sun itself.
  if (plans.length ? plans.some((p) => p.last.getTime() >= now.getTime()) : now < today.time) return { day: today, plans, missed: null };
  const day = sunDay(home, kind, addDays(today.date, 1));
  // Until it is over, someone may already be on their way to today's.
  const over = kind === "sunset" ? today.twilight.getTime() : Math.max(today.time.getTime(), ...plans.map((p) => p.ridge.getTime())) + 30 * 60000;
  return { day, plans: await plansFor(day, home, pace, withMine), missed: now.getTime() <= over ? today : null };
}

export type SpotRating = { score: number; word: string; early: boolean; forecast: Forecast };

/**
 * How good it should be at one spot: the sky over that spot, less a little when
 * hills or trees there take the sun away before the best of it.
 */
export async function rateSpot(plan: Plan, day: SunDay, now: Date): Promise<SpotRating | null> {
  // Cloud forecasts come on a coarse grid, so nearby spots share one lookup.
  const grid = (v: number) => Math.round(v * 4) / 4;
  const forecast = await getForecast({ lat: grid(plan.spot.view.lat), lon: grid(plan.spot.view.lon) }, day, now);
  if (!forecast) return null;
  const blocked = Math.min(15, Math.max(0, (plan.lostMin - 5) * 0.5));
  const score = Math.max(0, Math.round(forecast.score - blocked));
  return { score, word: forecast.early ? hintFor(score) : levelFor(score).word, early: forecast.early, forecast };
}

/** Everything the Next and Spots tabs need, worked out for the saved home area. */
export async function loadNext({ k, d }: When = {}, now: Date = new Date()) {
  const [kind, home, pace] = await Promise.all([readKind(k), readHome(), readPace()]);
  const next = await nextReachable(kind, home, pace, now, true);
  const today = todayYmd(now);
  const asked = isYmd(d) && d !== next.day.date && daysBetween(today, d) >= 0 && daysBetween(today, d) <= 7;
  const day = asked ? sunDay(home, kind, d) : next.day;
  const row = [0, 1, 2].map((n) => addDays(next.day.date, n));
  if (!row.includes(day.date)) row.push(day.date);
  row.sort();
  const [plans, ...forecasts] = await Promise.all([asked ? plansFor(day, home, pace, true) : next.plans, ...row.map((date) => getForecast(home, sunDay(home, kind, date), now))]);
  const ratings = Object.fromEntries(await Promise.all(plans.map(async (p) => [p.spot.id, await rateSpot(p, day, now)] as const)));
  const days = row.map((date, i) => ({ date, forecast: forecasts[i] }));
  return { now, kind, home, day, plans, picks: choosePicks(plans.filter((p) => !p.spot.private), ratings, now), mine: plans.filter((p) => p.spot.private), ratings, days, forecast: days.find((x) => x.date === day.date)?.forecast ?? null, missed: asked ? null : next.missed };
}

/** One spot on one day. Without a date it is today's until that is over, then tomorrow's. A sunset-only spot always gets its sunset. */
export async function loadSpotPlan(id: string, { k, d }: When = {}, now: Date = new Date()) {
  const spot = await findSpot(id);
  if (!spot) return null;
  const [asked, home, pace] = await Promise.all([readKind(k), readHome(), readPace()]);
  const kind = kindFor(spot, asked);
  if (isYmd(d)) {
    const day = sunDay(home, kind, d);
    const plan = await planFor(spot, day, home, pace);
    return { home, day, spot, plan };
  }
  const today = sunDay(home, kind, todayYmd(now));
  const plan = await planFor(spot, today, home, pace);
  if (now <= (kind === "sunset" ? today.twilight : plan.ridge)) return { home, day: today, spot, plan };
  const day = sunDay(home, kind, addDays(today.date, 1));
  return { home, day, spot, plan: await planFor(spot, day, home, pace) };
}

/** A week of forecasts from the next one that can still be reached. */
export async function loadWeek(k?: string, now: Date = new Date()) {
  const [kind, home, pace] = await Promise.all([readKind(k), readHome(), readPace()]);
  const next = await nextReachable(kind, home, pace, now);
  const days = await Promise.all(
    Array.from({ length: 7 }, async (_, n) => {
      const day = sunDay(home, kind, addDays(next.day.date, n));
      return { day, forecast: await getForecast(home, day, now) };
    }),
  );
  return { kind, days };
}
