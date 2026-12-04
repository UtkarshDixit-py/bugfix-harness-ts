/**
 * How we start tests inside the sandbox.
 *
 * Eval cases use Node's built-in test runner (`node:test`), which needs no
 * network and no packages inside the copied repo. Because those cases are
 * TypeScript, we either:
 *   - rely on Node 22.6+ type stripping (`node --experimental-strip-types`), or
 *   - load `tsx` from *this* project's node_modules (already installed,
 *     works offline, used on Node 20).
 *
 * Docker mode always uses type stripping, because the optional image is
 * Node 22 and we do not mount the host's node_modules into the container.
 */

import { spawnSync } from "node:child_process";
import type { SandboxMode } from "./sandbox.ts";

function nodeMajorMinor(nodeBin: string): { major: number; minor: number } | null {
  const probe = spawnSync(nodeBin, ["-p", "process.versions.node"], {
    encoding: "utf8",
    timeout: 5000,
  });
  if (probe.error || probe.status !== 0) return null;
  const [major, minor] = (probe.stdout || "").trim().split(".").map(Number);
  if (!Number.isFinite(major) || !Number.isFinite(minor)) return null;
  return { major, minor };
}

/** Node 22.6+ can strip types; 23.6+ does it by default. */
export function nativeTypeStripping(nodeBin: string): "default" | "flag" | "no" {
  const ver = nodeMajorMinor(nodeBin);
  if (!ver) return "no";
  if (ver.major > 23 || (ver.major === 23 && ver.minor >= 6)) return "default";
  if (ver.major > 22 || (ver.major === 22 && ver.minor >= 6)) return "flag";
  return "no";
}

export function resolveTsxLoader(): string {
  // import.meta.resolve looks in this package's node_modules, even though
  // the sandbox's current directory is a temp copy of some other repo.
  return import.meta.resolve("tsx");
}

/**
 * Build the argv for `sandbox.run(...)` that executes the case's tests.
 * `nodeBin` is `process.execPath` in subprocess mode, or `"node"` in Docker.
 */
export function testCommand(nodeBin: string, mode: SandboxMode): string[] {
  const tail = ["--test", "--test-reporter=spec"];
  if (mode === "docker") {
    return [nodeBin, "--experimental-strip-types", ...tail];
  }
  const support = nativeTypeStripping(nodeBin);
  if (support === "default") return [nodeBin, ...tail];
  if (support === "flag") return [nodeBin, "--experimental-strip-types", ...tail];
  return [nodeBin, "--import", resolveTsxLoader(), ...tail];
}
