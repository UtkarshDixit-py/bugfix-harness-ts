import { test } from "node:test";
import assert from "node:assert/strict";
import { factorial } from "./factorial.ts";

test("zero and one", () => {
  assert.equal(factorial(0), 1);
  assert.equal(factorial(1), 1);
});

test("small values", () => {
  assert.equal(factorial(3), 6);
  assert.equal(factorial(5), 120);
});

test("negative throws", () => {
  assert.throws(() => factorial(-1), RangeError);
});
