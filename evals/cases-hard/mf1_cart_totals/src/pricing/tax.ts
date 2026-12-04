/** Tax in cents for an amount, rounded to the nearest cent. */
export function taxCents(amountCents: number, ratePercent: number): number {
  return Math.round((amountCents * ratePercent) / 100);
}
