/** Convert "n tokens per second" into tokens per millisecond. */
export function perSecond(n: number): number {
  return n / 1000;
}

/** Convert "n tokens per minute" into tokens per millisecond. */
export function perMinute(n: number): number {
  return n / 60_000;
}
