import { test } from "node:test";
import assert from "node:assert/strict";
import { sumToN } from "./sumToN.ts";

test("zero and negative", () => {
  assert.equal(sumToN(0), 0);
  assert.equal(sumToN(-3), 0);
});

test("one", () => {
  assert.equal(sumToN(1), 1);
});

test("five", () => {
  assert.equal(sumToN(5), 15);
});

test("ten", () => {
  assert.equal(sumToN(10), 55);
});
