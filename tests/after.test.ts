import assert from "node:assert/strict";
import test from "node:test";
import { agreed } from "../lib/facing";
import { askAt, packOut, parseOut, timeToAsk, withOut, withoutOut } from "../lib/outings";

const at = (h: number, m = 0) => new Date(Date.UTC(2026, 11, 23, h, m));

test("trips survive the cookie, and a later choice replaces an earlier one", () => {
  const a = { id: "monocacy-hill", date: "2026-12-23", kind: "sunset" as const };
  const b = { ...a, id: "welkinweir" };
  const c = { ...a, kind: "sunrise" as const };
  const list = withOut(withOut(withOut([], a), c), b);
  assert.deepEqual(parseOut(packOut(list)), [b, c]);
  assert.deepEqual(withoutOut(list, b), [c]);
  assert.deepEqual(parseOut("x~bad~sunset.<script>~2026-12-23~sunset"), []);
  assert.deepEqual(parseOut(undefined), []);
});

test("the message waits for the walk and the drive home, but not past 9:30 pm", () => {
  const winter = { kind: "sunset" as const, official: at(21, 40), ridge: at(21, 35), twilight: at(22, 11), hikeMin: 25, driveMin: 23 };
  assert.equal(askAt(winter).toISOString(), at(23, 4).toISOString());
  // Late June: 8:36 pm sunset, an hour's drive.
  const day = (h: number, m: number) => new Date(Date.UTC(2027, 5, 22, h, m));
  const summer = { kind: "sunset" as const, official: day(0, 36), ridge: day(0, 33), twilight: day(1, 9), hikeMin: 20, driveMin: 60 };
  assert.equal(askAt(summer).toISOString(), day(1, 30).toISOString());
});

test("home asks from twenty minutes after until a day and a half later", () => {
  const sun = at(21, 40);
  assert.equal(timeToAsk(sun, at(21, 50)), false);
  assert.equal(timeToAsk(sun, at(22, 5)), true);
  assert.equal(timeToAsk(sun, at(21 + 24, 0)), true);
  assert.equal(timeToAsk(sun, at(21 + 48, 0)), false);
});

test("people can take a spot off sunrise together, but never add one or empty it", () => {
  const both = { sunset: true, sunrise: true };
  const dusk = { sunset: true, sunrise: false };
  assert.deepEqual(agreed(both, { s: 2, r: 0, b: 0 }), both);
  assert.deepEqual(agreed(both, { s: 3, r: 0, b: 1 }), dusk);
  assert.deepEqual(agreed(both, { s: 2, r: 0, b: 2 }), both);
  assert.deepEqual(agreed(dusk, { s: 0, r: 0, b: 9 }), dusk);
  assert.deepEqual(agreed(dusk, { s: 0, r: 9, b: 0 }), dusk);
  assert.deepEqual(agreed(dusk, { s: 0, r: 0, b: 3 }, "b"), both);
});
