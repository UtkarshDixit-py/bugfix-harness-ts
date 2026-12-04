import { mkdtempSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { IssueError, loadIssue } from "../src/issue.ts";

describe("loadIssue", () => {
  it("reads a local file", async () => {
    const file = path.join(mkdtempSync(path.join(os.tmpdir(), "harness-test-")), "issue.md");
    writeFileSync(file, "broken adder\n");
    expect(await loadIssue(file)).toBe("broken adder\n");
  });

  it("rejects a path that is not a file or GitHub URL", async () => {
    await expect(loadIssue("not-a-real-path-or-url")).rejects.toThrow(IssueError);
    await expect(loadIssue("not-a-real-path-or-url")).rejects.toThrow(/not a file/);
  });

  it("fetches a public GitHub issue through the API", async () => {
    const originalFetch = globalThis.fetch;
    let capturedUrl = "";
    let capturedUa = "";
    globalThis.fetch = async (input, init) => {
      capturedUrl = String(input);
      capturedUa = new Headers(init?.headers).get("User-Agent") || "";
      return new Response(
        JSON.stringify({
          title: "Bug in add()",
          body: "It subtracts.",
          html_url: "https://github.com/acme/demo/issues/7",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    };
    try {
      const text = await loadIssue("https://github.com/acme/demo/issues/7");
      expect(capturedUrl).toBe("https://api.github.com/repos/acme/demo/issues/7");
      expect(capturedUa).toContain("bugfix-harness-ts");
      expect(text).toContain("Bug in add()");
      expect(text).toContain("It subtracts.");
      expect(text).toContain("https://github.com/acme/demo/issues/7");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
