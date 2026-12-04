import { test } from "node:test";
import assert from "node:assert/strict";
import { freeSlots } from "../src/availability.ts";
import { BookingBook } from "../src/bookings.ts";
import { ResourceRegistry } from "../src/resources.ts";
import { generateSlots } from "../src/slots.ts";
import { duration } from "../src/timeRange.ts";

const window = { start: 540, end: 720 }; // 09:00 to 12:00

test("slots are back-to-back and exactly as long as requested", () => {
  const slots = generateSlots(window, 60);
  assert.deepEqual(slots, [
    { start: 540, end: 600 },
    { start: 600, end: 660 },
    { start: 660, end: 720 },
  ]);
  for (const s of slots) assert.equal(duration(s), 60);
});

test("a trailing partial slot is dropped", () => {
  assert.deepEqual(generateSlots({ start: 0, end: 100 }, 45), [
    { start: 0, end: 45 },
    { start: 45, end: 90 },
  ]);
});

test("free slots skip only the booked hour", () => {
  const book = new BookingBook(new ResourceRegistry().register("Oak"));
  book.add({ resource: "Oak", who: "ana", start: 600, end: 660 });
  assert.deepEqual(freeSlots(book, "Oak", window, 60), [
    { start: 540, end: 600 },
    { start: 660, end: 720 },
  ]);
});

test("a booking that straddles two slots blocks both", () => {
  const book = new BookingBook(new ResourceRegistry().register("Oak"));
  book.add({ resource: "Oak", who: "ana", start: 630, end: 690 });
  assert.deepEqual(freeSlots(book, "Oak", window, 60), [{ start: 540, end: 600 }]);
});
