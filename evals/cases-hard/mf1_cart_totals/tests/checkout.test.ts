import { test } from "node:test";
import assert from "node:assert/strict";
import { Cart } from "../src/cart.ts";
import { checkout } from "../src/checkout.ts";

test("no coupon, simple prices", () => {
  const cart = new Cart().add("PEN", 2).add("TAPE", 1);
  assert.deepEqual(checkout(cart, { taxRatePercent: 10 }), {
    subtotalCents: 500,
    discountCents: 0,
    taxCents: 50,
    totalCents: 550,
  });
});

test("coupon and tax on an order with 19.99 and 4.35 items", () => {
  const cart = new Cart().add("LAMP", 3).add("NOTE", 2);
  assert.deepEqual(checkout(cart, { coupon: "SAVE10", taxRatePercent: 8 }), {
    subtotalCents: 6867,
    discountCents: 687,
    taxCents: 494,
    totalCents: 6674,
  });
});

test("25% coupon with 8.20 mug, case-insensitive code, 8.5% tax", () => {
  const cart = new Cart().add("MUG", 1).add("PEN", 4).add("TAPE", 3);
  assert.deepEqual(checkout(cart, { coupon: "save25", taxRatePercent: 8.5 }), {
    subtotalCents: 2020,
    discountCents: 505,
    taxCents: 129,
    totalCents: 1644,
  });
});

test("unknown coupon gives no discount", () => {
  const cart = new Cart().add("PEN", 2);
  assert.equal(checkout(cart, { coupon: "NOPE", taxRatePercent: 0 }).discountCents, 0);
});
