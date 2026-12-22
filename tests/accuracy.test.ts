import assert from "node:assert/strict";
import { test } from "node:test";
import { getForecast } from "../lib/forecast";
import { distance } from "../lib/geo";
import { horizonFrom, sunHiddenTime, surveyTerrain } from "../lib/horizon";
import { nextSunDay } from "../lib/sun";

const AT = { lat: 40.28, lon: -75.75 };
const SUNSET = nextSunDay(AT, new Date("2026-12-22T17:00:00Z"), "2026-12-22").sunset;
const json = (v: unknown) => new Response(JSON.stringify(v));

/** Invented land: ground height as a function of distance from the viewer. */
function land(heightAt: (metres: number) => number) {
  globalThis.fetch = (async (u: string) => {
    const q = new URL(u).searchParams;
    const lat = q.get("latitude")!.split(",").map(Number);
    const lon = q.get("longitude")!.split(",").map(Number);
    return json({ elevation: lat.map((la, i) => heightAt(distance(AT, { lat: la, lon: lon[i] }))) });
  }) as typeof fetch;
}
async function early(heightAt: (m: number) => number, trees = 0) {
  land(heightAt);
  const t = await surveyTerrain(AT, "west");
  assert.ok(t);
  const h = horizonFrom(t);
  return sunHiddenTime(h, AT, SUNSET, trees).minutesEarly;
}

test("flat land: same as the official sunset", async () => {
  const m = await early(() => 100);
  assert.ok(Math.abs(m) <= 1, `got ${m}`);
});
// In December here the sun drops about 0.15 degrees a minute, so 3 degrees of ridge is about 20 minutes.
test("a 3 degree ridge hides the sun about 20 minutes early", async () => {
  const m = await early((d) => (d > 1900 && d < 2500 ? 100 + 2200 * Math.tan((3 * Math.PI) / 180) : 100));
  assert.ok(m >= 18 && m <= 22, `got ${m}`);
});
// From 300 m above a plain the horizon dips about 0.52 degrees with refraction: 3 to 4 minutes later.
test("standing 300 m above a plain: sun sets a few minutes later", async () => {
  const m = await early((d) => (d < 60 ? 400 : 100));
  assert.ok(m <= -2 && m >= -5, `got ${m}`);
});
test("trees make it earlier", async () => {
  assert.ok((await early(() => 100, 3)) > (await early(() => 100, 0)) + 15);
});

type Sky = { low: number; mid: number; high: number; west?: number; rain?: number; rh?: number };
async function score(s: Sky) {
  const time = Array.from({ length: 120 }, (_, i) => new Date(Date.parse("2026-12-21T00:00:00Z") + i * 3600000).toISOString().slice(0, 16));
  const fill = (v: number) => time.map(() => v);
  globalThis.fetch = (async (u: string) => {
    if (u.includes("air-quality")) return json({ hourly: { time, aerosol_optical_depth: fill(0.12) } });
    const west = { hourly: { time, cloud_cover_low: fill(s.west ?? 0), cloud_cover_mid: fill(0) } };
    if (u.includes(",") && new URL(u).searchParams.get("latitude")!.includes(",")) return json([west, west, west]);
    return json({ hourly: { time, cloud_cover_low: fill(s.low), cloud_cover_mid: fill(s.mid), cloud_cover_high: fill(s.high), visibility: fill(25000), relative_humidity_2m: fill(s.rh ?? 55), precipitation_probability: fill(s.rain ?? 0) } });
  }) as typeof fetch;
  const f = await getForecast(AT, SUNSET);
  assert.ok(f);
  console.log(JSON.stringify(s), "->", f.score, f.word);
  return f;
}

test("skies land in a sensible order", async () => {
  const textbook = await score({ low: 5, mid: 30, high: 50 });
  const sheet = await score({ low: 0, mid: 0, high: 95 });
  const oneLayer = await score({ low: 4, mid: 37, high: 0, rh: 86 });
  const clear = await score({ low: 0, mid: 0, high: 0 });
  const blocked = await score({ low: 5, mid: 30, high: 50, west: 95 });
  const overcast = await score({ low: 95, mid: 80, high: 80, west: 90, rain: 40 });
  assert.equal(textbook.level, "magic");
  assert.equal(clear.level, "good");
  assert.equal(blocked.level, "dud");
  assert.equal(overcast.level, "dud");
  for (const f of [sheet, oneLayer]) assert.ok(f.score > clear.score && f.score < textbook.score);
});
