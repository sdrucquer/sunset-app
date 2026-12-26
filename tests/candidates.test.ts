import assert from "node:assert/strict";
import test from "node:test";
import { CANDIDATES } from "../lib/candidates";
import { distance } from "../lib/geo";
import { SPOTS } from "../lib/spots";

// Catches the easy mistakes in lib/candidates.json before anyone reviews it. See docs/ADDING_SPOTS.md.
const words = (v: unknown, what: string) => assert.ok(typeof v === "string" && v.trim().length > 0, `${what} is missing`);
const number = (v: unknown, what: string, min: number, max: number) => assert.ok(typeof v === "number" && v >= min && v <= max, `${what} should be a number from ${min} to ${max}`);

test("every id is used once", () => {
  const ids = [...SPOTS.map((s) => s.id), ...CANDIDATES.map((c) => c.spot.id)];
  assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), []);
});

for (const c of CANDIDATES) {
  const s = c.spot;
  test(`spot entry: ${s.id}`, () => {
    assert.match(s.id, /^(?!mine-|list-)[a-z0-9]+(-[a-z0-9]+)*$/, "id should be lowercase words with hyphens");
    for (const k of ["name", "blurb", "coordSource", "parkAt", "access", "accessSource", "mapsQuery"] as const) words(s[k], k);
    assert.ok(s.walkWord === "hike" || s.walkWord === "walk", 'walkWord should be "hike" or "walk"');
    // The lower 48 states and Spain: swapped or mistyped pins usually land outside both.
    for (const k of ["park", "view"] as const) {
      const spain = s[k]?.lon > -30;
      number(s[k]?.lat, `${k}.lat`, spain ? 36 : 24, spain ? 44 : 50);
      number(s[k]?.lon, `${k}.lon`, spain ? -9.5 : -125, spain ? 4.5 : -66);
    }
    assert.ok(distance(s.park, s.view) < 12000, "parking and the view are more than 12 km apart");
    number(s.fallbackHikeMin, "fallbackHikeMin", 0, 180);
    number(s.fallbackEarlyMin, "fallbackEarlyMin", 0, 90);
    number(s.trees?.heightM, "trees.heightM", 0, 45);
    number(s.trees?.clearM, "trees.clearM", 0, 100000);
    if (s.trail) {
      number(s.trail.metres, "trail.metres", 0, 15000);
      number(s.trail.climb, "trail.climb", 0, 1500);
      assert.ok(s.trail.metres >= distance(s.park, s.view) * 0.9, "the trail is shorter than the straight line from parking to the view");
    }
    assert.equal(typeof s.sunrise?.ok, "boolean", "sunrise.ok should be true or false");
    words(s.sunrise.note, "sunrise.note");
    assert.equal(typeof s.accessOk, "boolean", "accessOk should be true or false");
    assert.ok(Array.isArray(s.facts), "facts should be a list");
    if (s.photo) {
      assert.match(s.photo.src, /^(https:\/\/|\/)/, "photo.src should be a web address");
      words(s.photo.credit, "photo.credit");
    }
    assert.ok(["strong", "maybe", "skip"].includes(c.verdict), 'verdict should be "strong", "maybe" or "skip"');
    words(c.why, "why");
    // One we're passing on doesn't need backing up.
    assert.ok(Array.isArray(c.sources) && (c.verdict === "skip" || c.sources.length > 0) && c.sources.every((x) => /^https?:\/\//.test(x.url)), "sources needs at least one link");
  });
}
