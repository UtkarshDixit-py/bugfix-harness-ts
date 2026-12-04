import { test } from "node:test";
import assert from "node:assert/strict";
import { sendAll } from "../src/notify/send.ts";
import type { Template } from "../src/notify/templates.ts";
import { FakeTransport } from "../src/transport.ts";
import type { Recipient } from "../src/types.ts";

const template: Template = { subject: "Big news", body: "Hi {{name}}, we have news." };
const noWait = async () => {};

test("every distinct recipient gets one personalised message", async () => {
  const transport = new FakeTransport();
  const report = await sendAll(
    [
      { email: "amy@example.com", name: "Amy" },
      { email: "bob@example.com", name: "Bob" },
    ],
    template,
    transport,
  );
  assert.equal(report.sent, 2);
  assert.deepEqual(transport.delivered.map((m) => m.body), ["Hi Amy, we have news.", "Hi Bob, we have news."]);
});

test("a temporary failure is retried and the message is delivered once", async () => {
  const transport = new FakeTransport(2);
  const report = await sendAll([{ email: "amy@example.com", name: "Amy" }], template, transport, {
    attempts: 3,
    wait: noWait,
  });
  assert.equal(report.sent, 1);
  assert.equal(transport.delivered.length, 1);
});

test("a send that keeps failing is reported, not thrown", async () => {
  const transport = new FakeTransport(10);
  const report = await sendAll([{ email: "amy@example.com", name: "Amy" }], template, transport, {
    attempts: 2,
    wait: noWait,
  });
  assert.equal(report.sent, 0);
  assert.deepEqual(report.failed, [{ email: "amy@example.com", error: "server busy" }]);
});

test("the same address listed twice is emailed once", async () => {
  const transport = new FakeTransport();
  const recipients: Recipient[] = [
    { email: "amy@example.com", name: "Amy" },
    { email: "amy@example.com", name: "Amy (again)" },
  ];
  const report = await sendAll(recipients, template, transport);
  assert.equal(report.sent, 1);
  assert.equal(transport.delivered.length, 1);
});

test("addresses that differ only by letter case or surrounding spaces are the same mailbox", async () => {
  const transport = new FakeTransport();
  const recipients: Recipient[] = [
    { email: "Bob@Example.com", name: "Bob" },
    { email: "carol@example.com", name: "Carol" },
    { email: "  bob@example.com ", name: "Robert" },
    { email: "CAROL@EXAMPLE.COM", name: "Carol" },
    { email: "dan@example.com", name: "Dan" },
  ];
  const report = await sendAll(recipients, template, transport);
  assert.equal(report.sent, 3);
  const mailboxes = transport.delivered.map((m) => m.to.trim().toLowerCase());
  assert.deepEqual(mailboxes, ["bob@example.com", "carol@example.com", "dan@example.com"]);
});

test("the first entry for a mailbox wins", async () => {
  const transport = new FakeTransport();
  await sendAll(
    [
      { email: "bob@example.com", name: "Bob" },
      { email: "BOB@example.com", name: "Robert" },
    ],
    template,
    transport,
  );
  assert.equal(transport.delivered[0]!.body, "Hi Bob, we have news.");
});
