import assert from "node:assert/strict";
import { test } from "node:test";
import { correction } from "../lib/checks";
import { chance } from "../lib/plan";
import { SPOTS } from "../lib/spots";

const at = SPOTS[1].view;
test("a sighting fixes its own time of year and leaves the far side alone", () => {
  const near = correction(at, "sunset", "2026-12-24", [{ date: "2026-12-22", lost: 20 }], () => 12);
  assert.ok(near > 6 && near < 8, `near ${near}`);
  const far = correction(at, "sunset", "2027-06-20", [{ date: "2026-12-22", lost: 20 }], () => 12);
  assert.ok(Math.abs(far) < 0.1, `far ${far}`);
});
test("a wild tap is ignored", () => assert.equal(correction(at, "sunset", "2026-12-24", [{ date: "2026-12-22", lost: 80 }], () => 12), 0));
test("several sightings settle on the middle", () => {
  const c = correction(at, "sunset", "2026-12-24", [18, 20, 19].map((lost, i) => ({ date: `2026-12-2${i}`, lost })), () => 12);
  assert.ok(c > 6 && c < 7.5, `${c}`);
});

test("three minutes late isn't too late", () => {
  const t = (m: number) => new Date(Date.UTC(2026, 11, 22, 20, m));
  const p = { kind: "sunset" as const, leave: t(32), last: t(42), driveMin: 40, hikeMin: 2, twilight: new Date(Date.UTC(2026, 11, 22, 22, 10)) };
  assert.equal(chance(p, t(30)), "time");
  assert.equal(chance(p, t(35)), "now");
  assert.equal(chance(p, t(50)), "glow");
  assert.equal(chance(p, new Date(Date.UTC(2026, 11, 22, 21, 40))), "late");
});
