import { readFileSync, mkdtempSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { applyReplacements, parseReplacements, runBare } from "../src/bare.ts";
import { ScriptedModel, type ModelResponse } from "../src/models.ts";
import { Sandbox, SandboxError } from "../src/sandbox.ts";
import { Tracer } from "../src/tracing.ts";
import { writeTinyRepo } from "./helpers.ts";

describe("bare baseline", () => {
  it("parses ### FILE replacement blocks", () => {
    const text = `
### FILE: add.ts
\`\`\`ts
export function add(a: number, b: number): number {
  return a + b;
}
\`\`\`

### FILE: util.ts
\`\`\`
const x = 1;
\`\`\`
`;
    const patches = parseReplacements(text);
    expect(patches["add.ts"]).toContain("return a + b");
    expect(patches["util.ts"]).toBe("const x = 1;\n");
  });

  it("rejects a patch that escapes the sandbox", () => {
    const repo = writeTinyRepo(mkdtempSync(path.join(os.tmpdir(), "harness-test-")));
    const box = new Sandbox(repo, { preferDocker: false });
    try {
      expect(() => applyReplacements(box, { "../outside.ts": "nope\n" })).toThrow(SandboxError);
    } finally {
      box.close();
    }
  });

  it("applies a scripted patch and passes tests", async () => {
    const repo = writeTinyRepo(mkdtempSync(path.join(os.tmpdir(), "harness-test-")));
    const reply: ModelResponse = {
      content:
        "### FILE: add.ts\n" +
        "```ts\n" +
        "export function add(a: number, b: number): number {\n" +
        "  return a + b;\n" +
        "}\n" +
        "```\n",
      tool_calls: [],
      usage: null,
      reasoning_content: "the operator is wrong",
    };
    const model = new ScriptedModel([reply]);
    const trace = path.join(mkdtempSync(path.join(os.tmpdir(), "harness-test-")), "bare.jsonl");
    const box = new Sandbox(repo, { preferDocker: false });
    const tracer = new Tracer(trace);
    try {
      const result = await runBare(model, box, "addition is broken", tracer);
      expect(readFileSync(path.join(box.workdir, "add.ts"), "utf8")).toContain("return a + b");
      expect(result.success).toBe(true);
      expect(result.steps).toBe(1);
      expect(result.patches).toHaveProperty("add.ts");
    } finally {
      await tracer.close();
      box.close();
    }
    const events = readFileSync(trace, "utf8");
    expect(events).toContain("reasoning_content");
    expect(events).toContain("the operator is wrong");
  });
});
