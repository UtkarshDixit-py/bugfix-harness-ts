/** Return n! for n >= 0. Throw RangeError for negative n. */
export function factorial(n: number): number {
  if (n < 0) {
    throw new RangeError("n must be >= 0");
  }
  if (n === 0) {
    return 0;
  }
  return n * factorial(n - 1);
}
