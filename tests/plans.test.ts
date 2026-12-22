import assert from "node:assert/strict";
import { test } from "node:test";
import { skyChanged } from "../lib/planAlerts";
import { isPlanId } from "../lib/plans";

test("people hear about the sky only when the rating really moves", () => {
  assert.equal(skyChanged(null, 90), null);
  assert.equal(skyChanged("good", 60), null);
  assert.equal(skyChanged("good", 66), null, "just over the line isn't news");
  assert.equal(skyChanged("good", 72), "better");
  assert.equal(skyChanged("great", 64), null);
  assert.equal(skyChanged("great", 50), "worse");
  assert.equal(skyChanged("dud", 90), "better");
});

test("plan ids are checked before they reach the database", () => {
  assert.equal(isPlanId("abcdefghjkmnpq"), true);
  assert.equal(isPlanId("abc'; drop"), false);
  assert.equal(isPlanId(undefined), false);
});
