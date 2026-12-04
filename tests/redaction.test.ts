import { mkdtempSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { Tracer, redactSecrets } from "../src/tracing.ts";

describe("redaction", () => {
  const saved = process.env.OPENCODE_API_KEY;
  afterEach(() => {
    if (saved === undefined) delete process.env.OPENCODE_API_KEY;
    else process.env.OPENCODE_API_KEY = saved;
  });

  it("removes the key value and Authorization bearer tokens", () => {
    process.env.OPENCODE_API_KEY = "sk-test-1234567890abcdef";
    const text = redactSecrets('oops sk-test-1234567890abcdef and "Authorization": "Bearer abc.DEF-123"');
    expect(text).not.toContain("sk-test-1234567890abcdef");
    expect(text).not.toContain("abc.DEF-123");
    expect(text).toContain("[REDACTED]");
  });

  it("the Tracer redacts before writing to disk", async () => {
    process.env.OPENCODE_API_KEY = "sk-test-1234567890abcdef";
    const file = path.join(mkdtempSync(path.join(os.tmpdir(), "harness-test-")), "t.jsonl");
    const tracer = new Tracer(file);
    tracer.event("model_error", { error: "HTTP 401 for key sk-test-1234567890abcdef Bearer sk-test-1234567890abcdef" });
    await tracer.close();
    const text = readFileSync(file, "utf8");
    expect(text).not.toContain("sk-test-1234567890abcdef");
    expect(text).toContain("[REDACTED]");
  });

  it("leaves ordinary text alone", () => {
    expect(redactSecrets("nothing secret here")).toBe("nothing secret here");
  });
});
