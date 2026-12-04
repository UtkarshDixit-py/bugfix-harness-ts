import { test } from "node:test";
import assert from "node:assert/strict";
import { BookingBook } from "../src/bookings.ts";
import { ConflictError, UnknownResourceError } from "../src/errors.ts";
import { ResourceRegistry } from "../src/resources.ts";

function makeBook(): BookingBook {
  return new BookingBook(new ResourceRegistry().register("Oak").register("Elm"));
}

test("overlapping bookings for the same room conflict", () => {
  const book = makeBook();
  book.add({ resource: "Oak", who: "ana", start: 540, end: 600 });
  assert.throws(() => book.add({ resource: "Oak", who: "ben", start: 570, end: 630 }), ConflictError);
});

test("different rooms never conflict", () => {
  const book = makeBook();
  book.add({ resource: "Oak", who: "ana", start: 540, end: 600 });
  book.add({ resource: "Elm", who: "ben", start: 540, end: 600 });
  assert.equal(book.forResource("Elm").length, 1);
});

test("a booking can start exactly when the previous one ends", () => {
  const book = makeBook();
  book.add({ resource: "Oak", who: "ana", start: 540, end: 600 });
  book.add({ resource: "Oak", who: "ben", start: 600, end: 660 });
  book.add({ resource: "Oak", who: "cy", start: 480, end: 540 });
  assert.deepEqual(
    book.forResource("Oak").map((b) => b.who),
    ["cy", "ana", "ben"],
  );
});

test("unknown rooms and backwards ranges are rejected", () => {
  const book = makeBook();
  assert.throws(() => book.add({ resource: "Pine", who: "x", start: 1, end: 2 }), UnknownResourceError);
  assert.throws(() => book.add({ resource: "Oak", who: "x", start: 60, end: 60 }), /end after/);
});
