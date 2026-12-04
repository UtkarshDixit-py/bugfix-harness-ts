import { test } from "node:test";
import assert from "node:assert/strict";
import { dedupeRecipients } from "../src/recipients.ts";

test("order is preserved and an empty list stays empty", () => {
  assert.deepEqual(dedupeRecipients([]), []);
  const list = [
    { email: "b@x.org", name: "B" },
    { email: "a@x.org", name: "A" },
  ];
  assert.deepEqual(dedupeRecipients(list), list);
});
