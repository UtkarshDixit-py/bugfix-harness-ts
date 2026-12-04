import { test } from "node:test";
import assert from "node:assert/strict";
import { formatMinutes, formatRange } from "../src/format.ts";
import { generateSlots } from "../src/slots.ts";

test("formatMinutes", () => {
  assert.equal(formatMinutes(0), "00:00");
  assert.equal(formatMinutes(545), "09:05");
  assert.equal(formatMinutes(1439), "23:59");
});

test("generated one-hour slots display as whole hours", () => {
  const labels = generateSlots({ start: 540, end: 720 }, 60).map(formatRange);
  assert.deepEqual(labels, ["09:00–10:00", "10:00–11:00", "11:00–12:00"]);
});
