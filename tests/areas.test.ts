import assert from "node:assert/strict";
import test from "node:test";
import { around, namesAnotherState } from "../lib/areas";

const PA = { id: "pa", view: { lat: 40.28, lon: -75.76 } };
const NH = { id: "nh", view: { lat: 43.7, lon: -72.29 } };
const ids = (home: { lat: number; lon: number }, spots = [PA, NH]) => around(home, spots).map((s) => s.id);

test("each area only gets its own spots", () => {
  assert.deepEqual(ids({ lat: 40.25, lon: -75.65 }), ["pa"]);
  assert.deepEqual(ids({ lat: 43.64, lon: -72.25 }), ["nh"]);
});

test("somewhere we have nothing still gets the list, so the screen isn't empty", () => {
  assert.deepEqual(ids({ lat: 34.05, lon: -118.24 }), ["pa", "nh"]);
});

test("a named state wins over the Pennsylvania town of the same name", () => {
  for (const q of ["Lebanon, NH", "lebanon, nh", "Lebanon NH 03766", "Hanover, New Hampshire", "Hanover new hampshire", "12 Main St, Concord, NH 03301"]) assert.equal(namesAnotherState(q), true, q);
  for (const q of ["Lebanon, PA", "Lebanon", "Pottstown", "19465", "Lebanon, Pennsylvania", "100 Washington Street, Pottstown", "Drive in", "859 Temple Road"]) assert.equal(namesAnotherState(q), false, q);
});
