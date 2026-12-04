import type { Cart } from "./cart.ts";
import { couponPercent, percentOffCents } from "./pricing/discounts.ts";
import { taxCents } from "./pricing/tax.ts";
import type { Totals } from "./types.ts";

export interface CheckoutOptions {
  coupon?: string;
  /** Tax rate as a percentage, e.g. 8 for 8%. */
  taxRatePercent: number;
}

/** Work out subtotal, discount, tax and total (all integer cents). */
export function checkout(cart: Cart, options: CheckoutOptions): Totals {
  const subtotalCents = cart.subtotalCents();
  const discountCents = percentOffCents(subtotalCents, couponPercent(options.coupon));
  const taxable = subtotalCents - discountCents;
  const tax = taxCents(taxable, options.taxRatePercent);
  return {
    subtotalCents,
    discountCents,
    taxCents: tax,
    totalCents: taxable + tax,
  };
}
