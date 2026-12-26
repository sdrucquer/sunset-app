import assert from "node:assert/strict";
import test from "node:test";
import { kindFor } from "../lib/spots";

const ok = { ok: true, note: "" };
const no = { ok: false, note: "" };

test("a sunset-only spot never gets a sunrise plan", () => {
  assert.equal(kindFor({ sunrise: no }, "sunrise"), "sunset");
  assert.equal(kindFor({ sunrise: no }, "sunset"), "sunset");
});

test("a sunrise-only spot never gets a sunset plan", () => {
  assert.equal(kindFor({ sunset: false, sunrise: ok }, "sunset"), "sunrise");
});

test("a spot good for both does what was asked", () => {
  assert.equal(kindFor({ sunrise: ok }, "sunrise"), "sunrise");
  assert.equal(kindFor({ sunrise: ok }, "sunset"), "sunset");
});
