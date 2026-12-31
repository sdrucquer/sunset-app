import assert from "node:assert/strict";
import test from "node:test";
import { distance } from "../lib/geo";
import { SPOTS } from "../lib/spots";
import { TRAIL_MAPS } from "../lib/trailMaps";

test("every trail map runs from its spot's car park to its view without gaps", () => {
  for (const [id, { line, steps }] of Object.entries(TRAIL_MAPS)) {
    const spot = SPOTS.find((s) => s.id === id);
    assert.ok(spot, `${id} isn't a spot`);
    const at = line.map(([lat, lon]) => ({ lat, lon }));
    assert.ok(distance(at[0], spot.park) < 100, `${id} starts away from the parking`);
    assert.ok(distance(at[at.length - 1], spot.view) < 200, `${id} ends away from the view`);
    for (let i = 1; i < at.length; i++) assert.ok(distance(at[i - 1], at[i]) < 60, `${id} jumps at point ${i}`);
    assert.ok(steps.length > 1);
  }
});
