const COUPONS: Record<string, number> = {
  SAVE10: 10,
  SAVE25: 25,
};

/** Percentage off for a coupon code (0 if the code is unknown or missing). */
export function couponPercent(code: string | undefined): number {
  if (!code) return 0;
  return COUPONS[code.toUpperCase()] ?? 0;
}

/** Discount in cents for a percentage off the subtotal, rounded to the nearest cent. */
export function percentOffCents(subtotalCents: number, percent: number): number {
  return Math.round((subtotalCents * percent) / 100);
}
