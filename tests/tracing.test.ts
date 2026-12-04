import { mkdtempSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { render } from "../src/show-trace.ts";
import { Tracer, loadEvents } from "../src/tracing.ts";

describe("tracing", () => {
  it("writes JSONL events and the pretty printer shows them", async () => {
    const file = path.join(mkdtempSync(path.join(os.tmpdir(), "harness-test-")), "run.jsonl");
    const tracer = new Tracer(file);
    tracer.event("run_start", { mode: "harness", max_steps: 5 });
    tracer.event("model_response", {
      step: 1,
      content: "ok",
      reasoning_content: "considering options",
      tool_calls: [{ id: "c1", name: "list_files", arguments: { path: "." } }],
      usage: { prompt_tokens: 3, completion_tokens: 2, total_tokens: 5 },
      duration_ms: 12.5,
    });
    tracer.event("run_end", {
      success: true,
      steps: 1,
      duration_s: 0.2,
      reason: "finish",
      summary: "done",
    });
    await tracer.close();

    const events = await loadEvents(file);
    expect(events.map((e) => e.event)).toEqual(["run_start", "model_response", "run_end"]);
    expect(events[1]!.reasoning_content).toBe("considering options");

    const pretty = await render(file);
    expect(pretty).toContain("Trace:");
    expect(pretty).toContain("MODEL_RESPONSE");
    expect(pretty).toContain("considering options");
    expect(pretty).toContain("list_files");
    expect(pretty).toContain("RUN_END");
  });
});
