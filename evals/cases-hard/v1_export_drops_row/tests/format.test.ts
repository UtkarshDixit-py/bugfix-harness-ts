import { test } from "node:test";
import assert from "node:assert/strict";
import { escapeField } from "../src/util/escape.ts";
import { formatDate } from "../src/format/date.ts";

test("escapeField quotes only when needed", () => {
  assert.equal(escapeField("plain"), "plain");
  assert.equal(escapeField("a,b"), '"a,b"');
  assert.equal(escapeField('say "hi"'), '"say ""hi"""');
});

test("formatDate uses the UTC date", () => {
  assert.equal(formatDate("2026-03-04T23:59:59Z"), "2026-03-04");
  assert.equal(formatDate("2026-03-05T00:00:00Z"), "2026-03-05");
  assert.throws(() => formatDate("not a date"), /bad date/);
});
