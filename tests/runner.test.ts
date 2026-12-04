import { mkdtempSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { aggregate, renderMarkdown, runOnce, type RunRecord } from "../evals/runner.ts";
import { SUITES } from "../evals/suites.ts";

const rec = (over: Partial<RunRecord>): RunRecord => ({
  suite: "hard",
  caseName: "c1",
  mode: "bare",
  pass: 1,
  passed: true,
  steps: 1,
  timeS: 2,
  promptTokens: 100,
  completionTokens: 20,
  totalTokens: 120,
  reason: "tests_passed",
  summary: "",
  ...over,
});

describe("aggregate / renderMarkdown", () => {
  it("computes pass counts and means per case and mode", () => {
    const records = [
      rec({ pass: 1, passed: true, steps: 1, timeS: 2, totalTokens: 100 }),
      rec({ pass: 2, passed: false, steps: 3, timeS: 4, totalTokens: 300 }),
      rec({ mode: "harness", passed: true, steps: 6, timeS: 10, totalTokens: 1000 }),
    ];
    const bare = aggregate(records, "bare", "c1");
    expect(bare).toMatchObject({ runs: 2, passes: 1, meanSteps: 2, meanTimeS: 3, meanTokens: 200, totalTokens: 400 });
    expect(aggregate(records, "harness")).toMatchObject({ runs: 1, passes: 1, meanTokens: 1000 });
  });

  it("a missing usage is reported as n/a, not 0", () => {
    const cell = aggregate([rec({ totalTokens: null })], "bare");
    expect(cell.meanTokens).toBeNull();
  });

  it("labels scripted output as plumbing-only", () => {
    const md = renderMarkdown([rec({})], {
      suite: SUITES.hard,
      scripted: true,
      elapsedS: 1,
      passesRequested: 1,
      passesCompleted: 1,
      stoppedForBudget: false,
      tokenBudget: null,
      contextCapChars: 60000,
      maxSteps: 25,
      model: "scripted",
    });
    expect(md).toContain("PLUMBING-ONLY");
    expect(md).toContain("not** real model results");
    expect(md).toContain("1/1");
  });
});

describe("scripted hard-suite smoke test", () => {
  it("replays a reference fix in both modes and the tests pass", async () => {
    const out = mkdtempSync(path.join(os.tmpdir(), "harness-test-"));
    const caseDir = path.join(SUITES.hard.casesDir, "mf2_booking_slots");
    for (const mode of ["bare", "harness"] as const) {
      const r = await runOnce(caseDir, mode, 1, {
        suite: SUITES.hard,
        scripted: true,
        outDir: out,
        preferDocker: false,
        testTimeout: 60,
        maxSteps: 25,
        contextCapChars: 60000,
      });
      expect(r.passed, `${mode}: ${r.summary}`).toBe(true);
    }
    const trace = readFileSync(path.join(out, "traces/hard/mf2_booking_slots_bare_p1.jsonl"), "utf8");
    expect(trace).toContain("bare_context");
  }, 60_000);
});
