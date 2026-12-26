import assert from "node:assert/strict";
import test from "node:test";
import { missingHills, sidesFor } from "../lib/hills";
import type { Spot } from "../lib/spots";

const spot = (id: string, sunrise: boolean, sunset?: boolean) => ({ id, sunset, sunrise: { ok: sunrise, note: "" } }) as Spot;

test("only the sides a spot is used for are measured", () => {
  assert.deepEqual(sidesFor(spot("a", false)), ["west"]);
  assert.deepEqual(sidesFor(spot("b", true)), ["west", "east"]);
  assert.deepEqual(sidesFor(spot("c", true, false)), ["east"]);
});

test("live spots come first, done ones are skipped, and it stops at the limit", async () => {
  const done = new Set(["a:west"]);
  const list = [spot("a", true), spot("b", false), spot("a", true), spot("c", false)];
  const next = await missingHills(list, async (s, side) => done.has(`${s.id}:${side}`), 2);
  assert.deepEqual(next.map((n) => `${n.spot.id}:${n.side}`), ["a:east", "b:west"]);
});
