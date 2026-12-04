import type { TimeRange } from "./timeRange.ts";

/**
 * Cut an opening-hours window into back-to-back slots of `lengthMinutes`.
 * A trailing piece that is shorter than a full slot is dropped.
 */
export function generateSlots(window: TimeRange, lengthMinutes: number): TimeRange[] {
  if (lengthMinutes <= 0) throw new Error("slot length must be positive");
  const slots: TimeRange[] = [];
  for (let start = window.start; start + lengthMinutes <= window.end; start += lengthMinutes) {
    slots.push({ start, end: start + lengthMinutes - 1 });
  }
  return slots;
}
