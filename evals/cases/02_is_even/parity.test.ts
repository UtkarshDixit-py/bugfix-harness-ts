import { test } from "node:test";
import assert from "node:assert/strict";
import { isEven } from "./parity.ts";

test("even positives", () => {
  assert.equal(isEven(0), true);
  assert.equal(isEven(2), true);
  assert.equal(isEven(14), true);
});

test("odd positives", () => {
  assert.equal(isEven(1), false);
  assert.equal(isEven(7), false);
});

test("negatives", () => {
  assert.equal(isEven(-2), true);
  assert.equal(isEven(-1), false);
});
