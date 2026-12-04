import { test } from "node:test";
import assert from "node:assert/strict";
import { uniquePreserveOrder } from "./unique.ts";

test("empty", () => {
  assert.deepEqual(uniquePreserveOrder([]), []);
});

test("already unique", () => {
  assert.deepEqual(uniquePreserveOrder([1, 2, 3]), [1, 2, 3]);
});

test("duplicates keep first seen", () => {
  assert.deepEqual(uniquePreserveOrder(["b", "a", "b", "c", "a"]), ["b", "a", "c"]);
});

test("integers with repeats", () => {
  assert.deepEqual(uniquePreserveOrder([2, 2, 1, 2, 3, 1]), [2, 1, 3]);
});
