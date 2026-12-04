import type { Cart } from "./cart.ts";
import { formatCents, toCents } from "./money.ts";
import type { Totals } from "./types.ts";
import { padLeft, padRight } from "./util/strings.ts";

/** Render a plain-text receipt. */
export function renderReceipt(cart: Cart, totals: Totals): string {
  const rows = cart.items().map((line) => {
    const lineCents = toCents(line.product.price) * line.qty;
    return `${padRight(`${line.qty} x ${line.product.name}`, 24)}${padLeft(formatCents(lineCents), 10)}`;
  });
  const money = (label: string, cents: number) => `${padRight(label, 24)}${padLeft(formatCents(cents), 10)}`;
  return [
    ...rows,
    "-".repeat(34),
    money("Subtotal", totals.subtotalCents),
    money("Discount", -totals.discountCents),
    money("Tax", totals.taxCents),
    money("Total", totals.totalCents),
  ].join("\n");
}
