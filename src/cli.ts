/**
 * Command-line entry for a single bug-fix run:
 *   npx tsx src/cli.ts --repo path/to/repo --issue path/to/issue.md
 *
 * Needs a live API key. For the plumbing smoke test, use the eval runner
 * with --scripted instead (that uses ScriptedModel, no key required).
 */

import { parseArgs } from "node:util";
import path from "node:path";
import { Agent, MAX_STEPS_DEFAULT } from "./agent.ts";
import { IssueError, loadIssue } from "./issue.ts";
import { ModelError, OpenAICompatModel } from "./models.ts";
import { Sandbox, SandboxError } from "./sandbox.ts";
import { Tools } from "./tools.ts";
import { Tracer } from "./tracing.ts";

function printHelp(): void {
  console.log(`Usage: npx tsx src/cli.ts --repo DIR --issue FILE_OR_URL [options]

Run the bug-fix agent on a repository and an issue.

Options:
  --repo DIR            Path to the repository to fix (required)
  --issue FILE_OR_URL   Path to an issue file, or a GitHub issue URL (required)
  --trace FILE          JSONL trace output (default: traces/run-<timestamp>.jsonl)
  --max-steps N         Max model rounds (default: ${MAX_STEPS_DEFAULT})
  --no-docker           Force the subprocess sandbox fallback
  --keep-workdir        Do not delete the sandbox temp dir when the run ends
  --test-timeout SEC    Seconds allowed for tests (default: 60)
  -h, --help            Show this help
`);
}

export async function main(argv = process.argv.slice(2)): Promise<number> {
  let values: Record<string, string | boolean | undefined>;
  try {
    ({ values } = parseArgs({
      args: argv,
      options: {
        repo: { type: "string" },
        issue: { type: "string" },
        trace: { type: "string" },
        "max-steps": { type: "string" },
        "no-docker": { type: "boolean", default: false },
        "keep-workdir": { type: "boolean", default: false },
        "test-timeout": { type: "string" },
        help: { type: "boolean", short: "h", default: false },
      },
      strict: true,
      allowPositionals: false,
    }));
  } catch (err) {
    console.error((err as Error).message);
    printHelp();
    return 2;
  }
  if (values.help) {
    printHelp();
    return 0;
  }
  if (!values.repo || !values.issue) {
    printHelp();
    return 2;
  }

  let issueText: string;
  try {
    issueText = await loadIssue(String(values.issue));
  } catch (err) {
    const message = err instanceof IssueError || err instanceof Error ? err.message : String(err);
    console.error(`error loading issue: ${message}`);
    return 2;
  }

  let model: OpenAICompatModel;
  try {
    model = new OpenAICompatModel();
  } catch (err) {
    const message = err instanceof ModelError || err instanceof Error ? err.message : String(err);
    console.error(`error creating model client: ${message}`);
    return 2;
  }

  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const tracePath = values.trace
    ? String(values.trace)
    : path.join("traces", `run-${stamp}.jsonl`);
  const maxSteps = Number(values["max-steps"] ?? MAX_STEPS_DEFAULT);
  const testTimeout = Number(values["test-timeout"] ?? 60);

  let sandbox: Sandbox;
  try {
    sandbox = new Sandbox(String(values.repo), {
      preferDocker: !values["no-docker"],
      keep: Boolean(values["keep-workdir"]),
    });
  } catch (err) {
    const message = err instanceof SandboxError || err instanceof Error ? err.message : String(err);
    console.error(`error creating sandbox: ${message}`);
    return 2;
  }

  console.log(`sandbox mode: ${sandbox.mode}`);
  console.log(`model: ${model.model}  base: ${model.baseUrl}`);
  console.log(`trace: ${tracePath}`);
  if (values["keep-workdir"]) console.log(`workdir kept at: ${sandbox.workdir}`);

  const tracer = new Tracer(tracePath);
  let verdict = "";
  let result;
  try {
    tracer.event("config", {
      repo: path.resolve(String(values.repo)),
      issue: String(values.issue),
      sandbox_mode: sandbox.mode,
      model: model.model,
      base_url: model.baseUrl,
      session_id: model.sessionId,
      max_steps: maxSteps,
    });
    const tools = new Tools(sandbox, testTimeout);
    const agent = new Agent(model, tools, tracer, { maxSteps });
    result = await agent.run(issueText);
    // Official verdict: run tests once more after the loop, same as the eval runner.
    verdict = await tools.runTests();
    tracer.event("final_tests", { result: verdict });
  } finally {
    await tracer.close();
    sandbox.close();
  }

  const passed = verdict.startsWith("TESTS_PASSED");
  console.log();
  console.log(`finished: ${result!.finished}  reason: ${result!.reason}`);
  console.log(`steps: ${result!.steps}  duration: ${result!.durationS.toFixed(2)}s`);
  if (result!.summary) console.log(`summary: ${result!.summary}`);
  console.log(`final tests: ${passed ? "PASS" : "FAIL"}`);
  console.log(verdict);
  console.log(`trace written to ${tracePath}`);
  console.log(`pretty-print: npx tsx src/show-trace.ts ${tracePath}`);
  return passed ? 0 : 1;
}

const entry = process.argv[1] ? path.basename(process.argv[1]) : "";
if (entry === "cli.ts" || entry === "cli.js") {
  process.exit(await main());
}

