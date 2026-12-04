import { describe, expect, it } from "vitest";
import { buildUserPrompt, collectSourceFiles, selectBareContext } from "../src/bare.ts";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const files = {
  "src/a.ts": "a".repeat(100),
  "src/b.ts": "b".repeat(100),
  "tests/a.test.ts": "t".repeat(100),
  "README.md": "r".repeat(100),
  "package.json": "p".repeat(100),
};

describe("selectBareContext", () => {
  it("includes every file when everything fits under the cap", () => {
    const ctx = selectBareContext(files, 10_000);
    expect(Object.keys(ctx.included).sort()).toEqual(Object.keys(files).sort());
    expect(ctx.omitted).toEqual([]);
    expect(ctx.totalChars).toBe(ctx.includedChars);
  });

  it("takes tests first, then source, then other files; whole files only", () => {
    // Room for exactly three 100-char files.
    const ctx = selectBareContext(files, 305);
    expect(Object.keys(ctx.included).sort()).toEqual(["src/a.ts", "src/b.ts", "tests/a.test.ts"]);
    expect(ctx.omitted.map((o) => o.path).sort()).toEqual(["README.md", "package.json"]);
    for (const [rel, content] of Object.entries(ctx.included)) expect(content).toBe(files[rel as keyof typeof files]);
  });

  it("a small file can still fit after a bigger one was skipped", () => {
    const ctx = selectBareContext({ "tests/big.test.ts": "t".repeat(90), "src/big.ts": "s".repeat(90), "package.json": "{}" }, 100);
    expect(Object.keys(ctx.included).sort()).toEqual(["package.json", "tests/big.test.ts"]);
    expect(ctx.omitted.map((o) => o.path)).toEqual(["src/big.ts"]);
  });

  it("with an even smaller cap, tests win over source", () => {
    const ctx = selectBareContext(files, 150);
    expect(Object.keys(ctx.included)).toEqual(["tests/a.test.ts"]);
    expect(ctx.omitted.map((o) => o.path)).toContain("src/a.ts");
  });

  it("the prompt lists omitted files by path and size", () => {
    const prompt = buildUserPrompt("the issue", selectBareContext(files, 150));
    expect(prompt).toContain("the issue");
    expect(prompt).toContain("### FILE: tests/a.test.ts");
    expect(prompt).not.toContain("### FILE: src/a.ts");
    expect(prompt).toContain("Files omitted");
    expect(prompt).toContain("- src/a.ts (100 chars)");
  });
});

describe("collectSourceFiles", () => {
  it("skips issue.md, lock files and node_modules", () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), "harness-test-"));
    mkdirSync(path.join(dir, "node_modules/x"), { recursive: true });
    writeFileSync(path.join(dir, "issue.md"), "issue");
    writeFileSync(path.join(dir, "package-lock.json"), "{}");
    writeFileSync(path.join(dir, "node_modules/x/i.js"), "x");
    writeFileSync(path.join(dir, "keep.ts"), "k");
    expect(Object.keys(collectSourceFiles(dir))).toEqual(["keep.ts"]);
  });
});
