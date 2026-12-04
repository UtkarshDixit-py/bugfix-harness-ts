import { test } from "node:test";
import assert from "node:assert/strict";
import { Cart } from "../src/cart.ts";
import { checkout } from "../src/checkout.ts";
import { formatCents } from "../src/money.ts";
import { renderReceipt } from "../src/receipt.ts";

test("formatCents", () => {
  assert.equal(formatCents(0), "$0.00");
  assert.equal(formatCents(5), "$0.05");
  assert.equal(formatCents(6867), "$68.67");
  assert.equal(formatCents(-505), "-$5.05");
});

test("receipt shows the right lines and totals", () => {
  const cart = new Cart().add("LAMP", 3).add("NOTE", 2);
  const totals = checkout(cart, { coupon: "SAVE10", taxRatePercent: 8 });
  const lines = renderReceipt(cart, totals).split("\n");
  assert.match(lines[0]!, /^3 x Desk Lamp\s+\$59\.97$/);
  assert.match(lines[1]!, /^2 x Notebook\s+\$8\.70$/);
  assert.match(lines[3]!, /^Subtotal\s+\$68\.67$/);
  assert.match(lines[4]!, /^Discount\s+-\$6\.87$/);
  assert.match(lines[5]!, /^Tax\s+\$4\.94$/);
  assert.match(lines[6]!, /^Total\s+\$66\.74$/);
});
