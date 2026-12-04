import { mkdtempSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { Sandbox } from "../src/sandbox.ts";
import { TOOL_SCHEMAS, Tools } from "../src/tools.ts";
import { writeTinyRepo } from "./helpers.ts";

const boxes: Sandbox[] = [];

function makeTools(): Tools {
  const repo = writeTinyRepo(mkdtempSync(path.join(os.tmpdir(), "harness-test-")));
  const box = new Sandbox(repo, { preferDocker: false });
  boxes.push(box);
  return new Tools(box);
}

afterEach(() => {
  while (boxes.length) boxes.pop()!.close();
});

describe("Tools", () => {
  it("exposes the six required tool schemas", () => {
    const names = new Set(
      TOOL_SCHEMAS.map((s) => (s.function as { name: string }).name),
    );
    expect(names).toEqual(
      new Set(["list_files", "read_file", "search", "edit_file", "run_tests", "finish"]),
    );
  });

  it("lists and reads files", () => {
    const tools = makeTools();
    const listing = tools.listFiles(".");
    expect(listing).toContain("add.ts");
    expect(listing).toContain("add.test.ts");
    expect(tools.readFile("add.ts")).toContain("return a - b");
  });

  it("searches file contents", () => {
    const tools = makeTools();
    expect(tools.search("return a - b")).toContain("add.ts:");
    expect(tools.search("definitely-not-here")).toBe("no matches");
  });

  it("edit_file copies new_str verbatim, including $$ and $& (regression)", async () => {
    const tools = makeTools();
    const tricky = "const label = `$${amount} & $& and $` end`;";
    const res = await tools.execute("edit_file", {
      path: "add.ts",
      old_str: "return a - b",
      new_str: tricky,
    });
    expect(res.ok).toBe(true);
    expect(tools.readFile("add.ts")).toContain(tricky);
  });

  it("edits a unique string and errors otherwise", async () => {
    const tools = makeTools();
    const ok = await tools.execute("edit_file", {
      path: "add.ts",
      old_str: "return a - b",
      new_str: "return a + b",
    });
    expect(ok.ok).toBe(true);
    expect(ok.result).toContain("1 replacement");
    expect(tools.readFile("add.ts")).toContain("return a + b");

    const missing = await tools.execute("edit_file", {
      path: "add.ts",
      old_str: "return a - b",
      new_str: "nope",
    });
    expect(missing.ok).toBe(false);
    expect(missing.result.toLowerCase()).toContain("not found");

    const ambiguous = await tools.execute("edit_file", {
      path: "add.ts",
      old_str: "a",
      new_str: "x",
    });
    expect(ambiguous.ok).toBe(false);
    expect(ambiguous.result.toLowerCase()).toContain("not unique");
  });

  it("rejects a path that escapes the sandbox", async () => {
    const tools = makeTools();
    const result = await tools.execute("edit_file", {
      path: "../secret.ts",
      old_str: "x",
      new_str: "y",
    });
    expect(result.ok).toBe(false);
    expect(result.result.toLowerCase()).toMatch(/escape|absolute/);
  });

  it("reports an unknown tool", async () => {
    const tools = makeTools();
    const result = await tools.execute("launch_missiles", {});
    expect(result.ok).toBe(false);
    expect(result.result).toContain("Unknown tool");
  });

  it("runs tests that fail, then pass after a fix", async () => {
    const tools = makeTools();
    const failed = await tools.runTests();
    expect(failed.startsWith("TESTS_FAILED")).toBe(true);
    tools.editFile("add.ts", "return a - b", "return a + b");
    const passed = await tools.runTests();
    expect(passed.startsWith("TESTS_PASSED")).toBe(true);
  });
});
