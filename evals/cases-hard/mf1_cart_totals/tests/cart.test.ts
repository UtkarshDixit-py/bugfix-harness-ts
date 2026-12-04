import { test } from "node:test";
import assert from "node:assert/strict";
import { Cart } from "../src/cart.ts";

test("empty cart has a zero subtotal", () => {
  assert.equal(new Cart().subtotalCents(), 0);
});

test("whole-dollar and half-dollar prices add up", () => {
  const cart = new Cart().add("PEN", 4).add("TAPE", 3);
  assert.equal(cart.subtotalCents(), 600 + 600);
});

test("adding the same sku twice merges the line", () => {
  const cart = new Cart().add("PEN", 1).add("PEN", 2);
  assert.equal(cart.items().length, 1);
  assert.equal(cart.items()[0]!.qty, 3);
});

test("subtotal for items priced like 19.99", () => {
  const cart = new Cart().add("LAMP", 3);
  assert.equal(cart.subtotalCents(), 5997);
});

test("remove drops a line", () => {
  const cart = new Cart().add("PEN", 1).add("MUG", 1).remove("PEN");
  assert.equal(cart.subtotalCents(), 820);
});
