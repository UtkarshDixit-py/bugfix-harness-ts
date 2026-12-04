import { test } from "node:test";
import assert from "node:assert/strict";
import { exportInBatches } from "../src/export/batch.ts";
import { MemoryWriter } from "../src/io/memoryWriter.ts";
import type { SaleRecord } from "../src/model/record.ts";

function makeRecords(n: number): SaleRecord[] {
  return Array.from({ length: n }, (_, i) => ({
    id: i + 1,
    customer: i % 4 === 0 ? `Smith, Jo ${i}` : `Customer ${i}`,
    amount: 10 + i + 0.5,
    at: `2026-03-04T${String(8 + (i % 14)).padStart(2, "0")}:15:00Z`,
  }));
}

function lines(writer: MemoryWriter): string[] {
  return writer.toString().split("\n").filter((l) => l !== "");
}

test("header comes first and dates are UTC calendar dates", () => {
  const out = new MemoryWriter();
  exportInBatches(makeRecords(4), 2, out);
  const got = lines(out);
  assert.equal(got[0], "id,customer,amount,date");
  assert.equal(got[1], '1,"Smith, Jo 0",10.50,2026-03-04');
  assert.equal(got[2], "2,Customer 1,11.50,2026-03-04");
});

test("an exact multiple of the batch size exports every row", () => {
  const out = new MemoryWriter();
  const rows = exportInBatches(makeRecords(9), 3, out);
  assert.equal(rows, 9);
  assert.equal(lines(out).length, 10);
});

test("a count that does not divide evenly still exports every row", () => {
  const out = new MemoryWriter();
  const rows = exportInBatches(makeRecords(11), 4, out);
  assert.equal(rows, 11);
  const got = lines(out);
  assert.equal(got.length, 12);
  assert.match(got[11]!, /^11,/);
});

test("fewer rows than one batch are still exported", () => {
  const out = new MemoryWriter();
  assert.equal(exportInBatches(makeRecords(3), 50, out), 3);
  assert.equal(lines(out).length, 4);
});

test("an empty export is just the header", () => {
  const out = new MemoryWriter();
  assert.equal(exportInBatches([], 5, out), 0);
  assert.deepEqual(lines(out), ["id,customer,amount,date"]);
});
