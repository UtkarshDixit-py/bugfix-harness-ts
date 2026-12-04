/**
 * A time range in minutes since midnight. `end` is the moment the range is
 * over, so 09:00 to 10:00 is { start: 540, end: 600 } and lasts 60 minutes.
 */
export interface TimeRange {
  start: number;
  end: number;
}

export function duration(range: TimeRange): number {
  return range.end - range.start;
}

/** True if the two ranges share any time. */
export function overlaps(a: TimeRange, b: TimeRange): boolean {
  return a.start <= b.end && b.start <= a.end;
}

/** True if `inner` fits entirely inside `outer`. */
export function contains(outer: TimeRange, inner: TimeRange): boolean {
  return inner.start >= outer.start && inner.end <= outer.end;
}
