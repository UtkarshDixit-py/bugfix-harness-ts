import type { TimeRange } from "./timeRange.ts";

/** 540 -> "09:00" */
export function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** { start: 540, end: 600 } -> "09:00–10:00" */
export function formatRange(range: TimeRange): string {
  return `${formatMinutes(range.start)}–${formatMinutes(range.end)}`;
}
