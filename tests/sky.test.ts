import assert from "node:assert/strict";
import test from "node:test";
import { skyNow, starAt } from "../lib/nightSky";

const [LAT, LON] = [40.25, -75.65];

test("the North Star sits as high as the latitude, due north", () => {
  for (const h of [0, 6, 12, 18]) {
    const p = starAt(37.95, 89.26, new Date(Date.UTC(2026, 11, 23, h)), LAT, LON);
    assert.ok(Math.abs(p.alt - LAT) < 1, `${p.alt}`);
    assert.ok(Math.min(p.az, 360 - p.az) < 1.2, `${p.az}`);
  }
});

test("Sirius tops out at 33 degrees due south, just before 1 am in late December", () => {
  let best = { alt: -90, az: 0, m: 0 };
  for (let m = 0; m < 720; m += 2) {
    const p = starAt(101.29, -16.72, new Date(Date.UTC(2026, 11, 23, 0, m)), LAT, LON);
    if (p.alt > best.alt) best = { ...p, m };
  }
  assert.ok(Math.abs(best.alt - 33) < 0.3);
  assert.ok(Math.abs(best.az - 180) < 1);
  // 05:00 UTC is midnight in Pennsylvania.
  assert.ok(best.m > 5 * 60 + 20 && best.m < 6 * 60 + 5, `${best.m}`);
});

test("moon and stars follow the real calendar", () => {
  const evening = (d: number) => skyNow(new Date(Date.UTC(2026, 11, d + 1, 0)), LAT, LON);
  assert.equal(evening(23).moon?.name, "Full moon");
  assert.ok((evening(22).moon?.lit ?? 0) > 0.95);
  assert.equal(evening(16).moon?.name, "First quarter");
  // A dark, moonless night at 10 pm: look at Orion.
  const moonless = skyNow(new Date(Date.UTC(2026, 11, 11, 3)), LAT, LON);
  assert.equal(moonless.moon, null);
  assert.match(moonless.caption, /^Orion/);
  const noon = skyNow(new Date(Date.UTC(2026, 11, 22, 17)), LAT, LON);
  assert.equal(noon.dark, 0);
  assert.equal(noon.moon, null);
  assert.ok(noon.climb > 0.97);
});
