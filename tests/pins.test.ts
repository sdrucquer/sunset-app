import assert from "node:assert/strict";
import { test } from "node:test";
import { pinFrom } from "../lib/pins";

test("reads a position from coordinates and maps links", () => {
  const want = { lat: 40.27625, lon: -75.76325 };
  for (const t of [
    "40.27625, -75.76325",
    "40.27625 -75.76325",
    "https://www.google.com/maps/place/Monocacy+Hill/@40.1,-75.1,15z/data=!3m1!4b1!4m6!3m5!1s0x0!8m2!3d40.27625!4d-75.76325!16s",
    "https://www.google.com/maps/search/40.27625,+-75.76325?entry=tts",
    "https://maps.apple.com/?ll=40.27625,-75.76325&q=Dropped%20Pin",
    "https://maps.apple.com/place?coordinate=40.27625%2C-75.76325&name=Hill",
    "https://www.google.com/maps/@40.27625,-75.76325,17z",
  ]) assert.deepEqual(pinFrom(t), want, t);
  for (const t of ["Monocacy Hill", "19465", "859 Temple Road, Pottstown", "https://maps.app.goo.gl/abc123"]) assert.equal(pinFrom(t), null, t);
});
