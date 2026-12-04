import type { BookingBook } from "./bookings.ts";
import { generateSlots } from "./slots.ts";
import { overlaps, type TimeRange } from "./timeRange.ts";

/** Slots inside `window` that nobody has booked yet for `resource`. */
export function freeSlots(
  book: BookingBook,
  resource: string,
  window: TimeRange,
  lengthMinutes: number,
): TimeRange[] {
  const taken = book.forResource(resource);
  return generateSlots(window, lengthMinutes).filter(
    (slot) => !taken.some((b) => overlaps(b, slot)),
  );
}
