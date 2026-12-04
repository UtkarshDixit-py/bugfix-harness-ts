/**
 * The "bare model" baseline, used by the eval runner.
 *
 * Instead of tools, we give the model the issue plus the repository's source
 * files in one shot, and ask it to return full replacements for the files it
 * wants to change. Then we apply those replacements and run the tests.
 *
 * Comparing this against the tool-using loop is the point of the eval:
 * does the harness actually help, or is one long prompt enough?
 *
 * HOW THE BARE CONTEXT IS BUILT (see selectBareContext below):
 *   - Every text file in the repo is a candidate, except issue.md (the issue
 *     is already in the prompt) and lock files.
 *   - If all candidates fit under a character cap (default 60,000 chars,
 *     roughly 15k tokens) the model sees ALL of them. Nothing is cut.
 *   - If they do not fit, files are taken in priority order: test files
 *     first, then source files, then everything else (README, package.json…),
 *     alphabetical inside each group. A file is included whole or not at all
 *     (the model must return whole files, so we never show half a file).
 *     The fill is greedy: a file that does not fit is skipped, and a later,
 *     smaller file may still fit. Skipped files are listed by path and size
 *     in the prompt, marked omitted.
 */

import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { ChatMessage, ModelClient, Usage } from "./models.ts";
import { ModelError } from "./models.ts";
import { Sandbox, SandboxError } from "./sandbox.ts";
import { SKIP_DIR_NAMES, Tools, toPosix } from "./tools.ts";
import type { Tracer } from "./tracing.ts";

export const DEFAULT_CONTEXT_CAP_CHARS = 60_000;

export const BARE_SYSTEM_PROMPT = `You are fixing a bug in a small TypeScript/JavaScript repository.

You will be given a bug report and the contents of the repository's files.
Reply with a complete replacement for each file you need to change, using
this exact format (repeat the block for every file you change):

### FILE: relative/path.ts
\`\`\`ts
// full new contents of the file
\`\`\`

Rules:
- Include only files you change.
- Do not change test files unless the issue says the tests themselves are wrong.
- Output no other commentary outside the FILE blocks.
`;

const FILE_BLOCK = /### FILE:\s+(\S+)\s*\n```(?:[^\n]*)\n(.*?)```/gs;

const TEXT_SUFFIXES = new Set([
  ".ts",
  ".js",
  ".mts",
  ".mjs",
  ".cts",
  ".cjs",
  ".md",
  ".txt",
  ".json",
  ".toml",
  ".yml",
  ".yaml",
]);

const EXCLUDED_NAMES = new Set(["issue.md", "package-lock.json"]);

export type BareResult = {
  success: boolean;
  steps: number;
  durationS: number;
  summary: string;
  reason: string;
  patches: Record<string, string>;
  testOutput: string;
  usage: Usage | null;
};

/** What the bare model was (and was not) shown. */
export type BareContext = {
  /** path -> contents, for the files that went into the prompt. */
  included: Record<string, string>;
  /** Files left out because they did not fit under the cap. */
  omitted: { path: string; chars: number }[];
  /** Total characters across all candidate files. */
  totalChars: number;
  includedChars: number;
  capChars: number;
};

export function collectSourceFiles(workdir: string): Record<string, string> {
  const files: Record<string, string> = {};
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      if (SKIP_DIR_NAMES.has(name)) continue;
      const full = path.join(dir, name);
      const st = statSync(full);
      if (st.isDirectory()) {
        walk(full);
        continue;
      }
      if (!st.isFile()) continue;
      if (EXCLUDED_NAMES.has(name)) continue;
      const ext = path.extname(name).toLowerCase();
      if (!TEXT_SUFFIXES.has(ext)) continue;
      const rel = toPosix(path.relative(workdir, full));
      try {
        files[rel] = readFileSync(full, "utf8");
      } catch {
        // Skip unreadable / binary files.
      }
    }
  };
  walk(workdir);
  return files;
}

/** 0 = test file, 1 = source file, 2 = anything else (README, package.json…). */
function priority(rel: string): number {
  if (/\.test\.[cm]?[jt]s$/.test(rel) || /(^|\/)tests?\//.test(rel)) return 0;
  if (/\.[cm]?[jt]s$/.test(rel)) return 1;
  return 2;
}

/** Decide which files fit in the bare prompt. See the comment at the top of this file. */
export function selectBareContext(
  files: Record<string, string>,
  capChars = DEFAULT_CONTEXT_CAP_CHARS,
): BareContext {
  const ordered = Object.keys(files).sort(
    (a, b) => priority(a) - priority(b) || a.localeCompare(b),
  );
  const included: Record<string, string> = {};
  const omitted: { path: string; chars: number }[] = [];
  let totalChars = 0;
  let includedChars = 0;
  for (const rel of ordered) {
    const content = files[rel]!;
    totalChars += content.length;
    if (includedChars + content.length <= capChars) {
      included[rel] = content;
      includedChars += content.length;
    } else {
      omitted.push({ path: rel, chars: content.length });
    }
  }
  return { included, omitted, totalChars, includedChars, capChars };
}

export function buildUserPrompt(issueText: string, ctx: BareContext): string {
  const parts = ["# Issue\n", issueText.trim(), "\n\n# Repository files\n"];
  for (const [rel, content] of Object.entries(ctx.included).sort(([a], [b]) => a.localeCompare(b))) {
    const lang = rel.endsWith(".ts") || rel.endsWith(".mts") ? "ts" : rel.endsWith(".json") ? "json" : "";
    parts.push(`\n### FILE: ${rel}\n\`\`\`${lang}\n${content}\n\`\`\`\n`);
  }
  if (ctx.omitted.length > 0) {
    parts.push(
      "\n# Files omitted (repository is larger than the context limit; contents not shown)\n",
    );
    for (const o of ctx.omitted) parts.push(`- ${o.path} (${o.chars} chars)\n`);
  }
  return parts.join("");
}

export function parseReplacements(text: string): Record<string, string> {
  if (!text) return {};
  const patches: Record<string, string> = {};
  for (const match of text.matchAll(FILE_BLOCK)) {
    patches[match[1]!] = match[2]!;
  }
  return patches;
}

export function applyReplacements(sandbox: Sandbox, patches: Record<string, string>): string[] {
  const applied: string[] = [];
  for (const [rel, body] of Object.entries(patches)) {
    const target = sandbox.resolve(rel);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, body, "utf8");
    applied.push(rel);
  }
  return applied;
}

export type BareOptions = {
  testTimeout?: number;
  contextCapChars?: number;
};

export async function runBare(
  model: ModelClient,
  sandbox: Sandbox,
  issueText: string,
  tracer: Tracer,
  options: BareOptions = {},
): Promise<BareResult> {
  const testTimeout = options.testTimeout ?? 60;
  const files = collectSourceFiles(sandbox.workdir);
  const ctx = selectBareContext(files, options.contextCapChars ?? DEFAULT_CONTEXT_CAP_CHARS);
  const messages: ChatMessage[] = [
    { role: "system", content: BARE_SYSTEM_PROMPT },
    { role: "user", content: buildUserPrompt(issueText, ctx) },
  ];
  const tRun = performance.now();
  tracer.event("run_start", { mode: "bare", file_count: Object.keys(ctx.included).length });
  tracer.event("bare_context", {
    cap_chars: ctx.capChars,
    total_chars: ctx.totalChars,
    included_chars: ctx.includedChars,
    included: Object.keys(ctx.included),
    omitted: ctx.omitted,
  });
  tracer.event("model_request", { step: 1, message_count: messages.length, mode: "bare" });
  const t0 = performance.now();
  let response;
  try {
    // No tools and no tool_choice — this is a single plain completion.
    response = await model.complete(messages, null, null);
  } catch (err) {
    const durationS = (performance.now() - tRun) / 1000;
    const message = err instanceof ModelError ? err.message : String(err);
    tracer.event("model_error", {
      step: 1,
      error: message,
      duration_ms: round2(performance.now() - t0),
    });
    tracer.event("run_end", {
      mode: "bare",
      success: false,
      steps: 1,
      duration_s: Number(durationS.toFixed(4)),
      reason: "model_error",
      summary: message,
    });
    return fail(durationS, message, "model_error", {}, null);
  }

  tracer.event("model_response", {
    step: 1,
    content: response.content,
    reasoning_content: response.reasoning_content,
    tool_calls: [],
    usage: response.usage,
    duration_ms: round2(performance.now() - t0),
  });

  const patches = parseReplacements(response.content || "");
  if (Object.keys(patches).length === 0) {
    const durationS = (performance.now() - tRun) / 1000;
    const summary = "Bare model returned no ### FILE: replacement blocks.";
    tracer.event("run_end", {
      mode: "bare",
      success: false,
      steps: 1,
      duration_s: Number(durationS.toFixed(4)),
      reason: "no_patches",
      summary,
    });
    return fail(durationS, summary, "no_patches", {}, response.usage);
  }

  try {
    const applied = applyReplacements(sandbox, patches);
    tracer.event("patches_applied", { files: applied });
    const tools = new Tools(sandbox, testTimeout);
    const t1 = performance.now();
    const testOutput = await tools.runTests();
    tracer.event("tool_result", {
      step: 1,
      id: "bare_tests",
      name: "run_tests",
      ok: true,
      result: testOutput,
      duration_ms: round2(performance.now() - t1),
    });
    const passed = testOutput.startsWith("TESTS_PASSED");
    const durationS = (performance.now() - tRun) / 1000;
    const summary = `Applied ${applied.length} file replacement(s); ${passed ? "tests passed." : "tests failed."}`;
    tracer.event("run_end", {
      mode: "bare",
      success: passed,
      steps: 1,
      duration_s: Number(durationS.toFixed(4)),
      reason: passed ? "tests_passed" : "tests_failed",
      summary,
      files: applied,
    });
    return {
      success: passed,
      steps: 1,
      durationS,
      summary,
      reason: passed ? "tests_passed" : "tests_failed",
      patches,
      testOutput,
      usage: response.usage,
    };
  } catch (err) {
    const durationS = (performance.now() - tRun) / 1000;
    const message = err instanceof SandboxError ? err.message : String(err);
    tracer.event("run_end", {
      mode: "bare",
      success: false,
      steps: 1,
      duration_s: Number(durationS.toFixed(4)),
      reason: "apply_error",
      summary: message,
    });
    return fail(durationS, message, "apply_error", patches, response.usage);
  }
}

function fail(
  durationS: number,
  summary: string,
  reason: string,
  patches: Record<string, string>,
  usage: Usage | null,
): BareResult {
  return { success: false, steps: 1, durationS, summary, reason, patches, testOutput: "", usage };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
