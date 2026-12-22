import assert from "node:assert/strict";
import { test } from "node:test";
import { getForecast } from "../lib/forecast";
import { distance } from "../lib/geo";
import { horizonFrom, sunEdge, surveyTerrain } from "../lib/horizon";
import { clockAp, sunDay } from "../lib/sun";

const AT = { lat: 40.28, lon: -75.75 };
const NOW = new Date("2026-12-22T17:00:00Z");
const DAY = sunDay(AT, "sunset", "2026-12-22");
const SUNRISE = sunDay(AT, "sunrise", "2026-12-22");
const json = (v: unknown) => new Response(JSON.stringify(v));

/** Invented land: ground height as a function of distance from the viewer. */
const land = (heightAt: (metres: number) => number) => async (points: { lat: number; lon: number }[]) => points.map((p) => heightAt(distance(AT, p)));

async function lost(heightAt: (m: number) => number, kind: "sunset" | "sunrise" = "sunset", trees = { heightM: 0, clearM: 0 }) {
  const t = await surveyTerrain(AT, kind === "sunset" ? "west" : "east", land(heightAt));
  assert.ok(t);
  return sunEdge(horizonFrom(t, trees), AT, (kind === "sunset" ? DAY : SUNRISE).time, kind).minutesLost;
}

for (const kind of ["sunset", "sunrise"] as const) {
  test(`${kind}, flat land: same as the official time`, async () => {
    const m = await lost(() => 100, kind);
    assert.ok(Math.abs(m) <= 1, `got ${m}`);
  });
  // In December here the sun moves about 0.15 degrees a minute, so 3 degrees of ridge is about 20 minutes.
  test(`${kind}, a 3 degree ridge costs about 20 minutes`, async () => {
    const m = await lost((d) => (d > 1900 && d < 2500 ? 100 + 2200 * Math.tan((3 * Math.PI) / 180) : 100), kind);
    assert.ok(m >= 18 && m <= 22, `got ${m}`);
  });
  // From 300 m above a plain the horizon dips about half a degree: 3 to 4 minutes extra.
  test(`${kind}, standing 300 m above a plain adds a few minutes`, async () => {
    const m = await lost((d) => (d < 60 ? 400 : 100), kind);
    assert.ok(m <= -2 && m >= -5, `got ${m}`);
  });
}
test("trees cost more sun the closer they start", async () => {
  const none = await lost(() => 100);
  const far = await lost(() => 100, "sunset", { heightM: 20, clearM: 1000 });
  const near = await lost(() => 100, "sunset", { heightM: 20, clearM: 300 });
  assert.ok(near > far && far > none, `${none} ${far} ${near}`);
});
test("sunrise and sunset are on the right day and side of noon", () => {
  assert.equal(clockAp(DAY.time), "4:40 PM");
  assert.match(clockAp(SUNRISE.time), /^7:2\d AM$/);
});
test("days out: a rating up to three days, then only a hint", async () => {
  await score({ low: 5, mid: 30, high: 50 });
  const near = await getForecast(AT, sunDay(AT, "sunset", "2026-12-25"), NOW);
  const far = await getForecast(AT, sunDay(AT, "sunset", "2026-12-26"), NOW);
  assert.equal(near?.word, "Magic");
  assert.equal(far?.word, "Promising");
  assert.equal(near?.moments.length, 7);
});

type Sky = { low: number; mid: number; high: number; west?: number; rain?: number; rh?: number };
async function score(s: Sky) {
  const time = Array.from({ length: 216 }, (_, i) => new Date(Date.parse("2026-12-21T00:00:00Z") + i * 3600000).toISOString().slice(0, 16));
  const fill = (v: number) => time.map(() => v);
  globalThis.fetch = (async (u: string) => {
    if (u.includes("air-quality")) return json({ hourly: { time, aerosol_optical_depth: fill(0.12) } });
    const west = { hourly: { time, cloud_cover_low: fill(s.west ?? 0), cloud_cover_mid: fill(0) } };
    if (u.includes(",") && new URL(u).searchParams.get("latitude")!.includes(",")) return json([west, west, west]);
    return json({ hourly: { time, cloud_cover_low: fill(s.low), cloud_cover_mid: fill(s.mid), cloud_cover_high: fill(s.high), visibility: fill(25000), relative_humidity_2m: fill(s.rh ?? 55), precipitation_probability: fill(s.rain ?? 0), cloud_cover: fill(s.high), temperature_2m: fill(38), apparent_temperature: fill(31), wind_speed_10m: fill(9), weather_code: fill(2) } });
  }) as typeof fetch;
  const f = await getForecast(AT, DAY, NOW);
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
