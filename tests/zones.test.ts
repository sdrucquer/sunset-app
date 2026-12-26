import assert from "node:assert/strict";
import test from "node:test";
import { namesSpain } from "../lib/areas";
import { datasetFor } from "../lib/horizon";
import { clockAp, dayWord, sunDay, todayYmd } from "../lib/sun";
import { zoneFor } from "../lib/zone";

const MADRID = { lat: 40.42, lon: -3.7 };
const POTTSTOWN = { lat: 40.25, lon: -75.65 };

test("each place keeps its own clock", () => {
  assert.equal(zoneFor(MADRID), "Europe/Madrid");
  assert.equal(zoneFor(POTTSTOWN), "America/New_York");
  assert.equal(zoneFor({ lat: 41.9, lon: -87.6 }), "America/Chicago");
});

test("Madrid's sunset is that day's, in Madrid time", () => {
  // Published times for Madrid: about 5:54 pm in late December, 9:48 pm in late June.
  const winter = sunDay(MADRID, "sunset", "2026-12-26");
  assert.match(clockAp(winter.time, winter.tz), /^5:5\d PM$/);
  assert.equal(todayYmd(winter.time, winter.tz), "2026-12-26");
  const summer = sunDay(MADRID, "sunset", "2027-06-21");
  assert.match(clockAp(summer.time, summer.tz), /^9:4\d PM$/);
  const rise = sunDay(MADRID, "sunrise", "2026-12-26");
  assert.match(clockAp(rise.time, rise.tz), /^8:3\d AM$/);
});

test("a day turns over at midnight there, not here", () => {
  const now = new Date("2026-12-27T00:30:00Z");
  assert.equal(todayYmd(now, "Europe/Madrid"), "2026-12-27");
  assert.equal(todayYmd(now), "2026-12-26");
  assert.equal(dayWord("2026-12-27", "long", now, "Europe/Madrid"), "Today");
  assert.equal(dayWord("2026-12-27", "long", now), "Tomorrow");
});

test("ground heights come from a map that covers the place", () => {
  assert.equal(datasetFor(POTTSTOWN), "ned10m");
  assert.equal(datasetFor(MADRID), "eudem25m");
});

test("Madrid means Spain unless a state is named", () => {
  assert.ok(namesSpain("Madrid") && namesSpain("Toledo, Spain") && namesSpain("Calle Mayor, España"));
  assert.ok(!namesSpain("Madrid, NY") && !namesSpain("Toledo, OH") && !namesSpain("Pottstown"));
});
