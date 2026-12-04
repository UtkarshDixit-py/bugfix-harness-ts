/**
 * Money helpers. All arithmetic in this project is done in integer cents so
 * we never accumulate floating point error across line items.
 */

/** Convert a price in dollars (e.g. 19.99) to integer cents. */
export function toCents(dollars: number): number {
  return Math.round(dollars * 100);
}

/** Format integer cents as a dollar string, e.g. 6867 -> "$68.67". */
export function formatCents(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  const dollars = Math.floor(abs / 100);
  const rest = String(abs % 100).padStart(2, "0");
  return `${sign}$${dollars}.${rest}`;
}
