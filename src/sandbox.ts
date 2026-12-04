/**
 * A disposable copy of a repository, plus a way to run commands inside it.
 *
 * Two execution modes:
 *   - docker: used when the Docker daemon is up AND the sandbox image is
 *     already present. Commands run with --network none and modest limits.
 *     Stronger isolation, but not a hardened multi-tenant jail.
 *   - subprocess (fallback): the default if Docker is missing. Path checks
 *     reject escapes from the temp dir and the environment is scrubbed of
 *     secrets, but this is NOT a security boundary. See the README.
 */

import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { mkdtempSync, mkdirSync, cpSync, rmSync, existsSync, statSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const SKIP_NAMES = new Set([
  "node_modules",
  ".git",
  ".venv",
  "venv",
  "__pycache__",
  ".pytest_cache",
  ".mypy_cache",
]);

// Host env vars that are safe to keep. Everything else (API keys,
// NODE_PATH, npm tokens, AWS/SSH credentials, …) is dropped.
const SAFE_ENV_KEYS = new Set([
  "PATH",
  "LANG",
  "LC_ALL",
  "LC_CTYPE",
  "LANGUAGE",
  "TERM",
  "TZ",
  "SYSTEMROOT",
  "WINDIR",
]);

export const DEFAULT_DOCKER_IMAGE = "bugfix-harness-ts-sandbox:latest";

export class SandboxError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SandboxError";
  }
}

export type CommandResult = {
  exitCode: number;
  output: string;
  timedOut: boolean;
  durationMs: number;
};

export type SandboxMode = "docker" | "subprocess";

export type SandboxOptions = {
  preferDocker?: boolean;
  dockerImage?: string;
  keep?: boolean;
};

export function dockerAvailable(): boolean {
  const probe = spawnSync("docker", ["info"], {
    timeout: 5000,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  return !probe.error && probe.status === 0;
}

export function dockerImagePresent(image: string): boolean {
  const probe = spawnSync("docker", ["image", "inspect", image], {
    timeout: 5000,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  return !probe.error && probe.status === 0;
}

export function chooseMode(preferDocker = true, image: string = DEFAULT_DOCKER_IMAGE): SandboxMode {
  if (preferDocker && dockerAvailable() && dockerImagePresent(image)) return "docker";
  return "subprocess";
}

function shouldCopy(src: string): boolean {
  const parts = src.split(path.sep);
  return !parts.some((part) => SKIP_NAMES.has(part));
}

export class Sandbox {
  readonly source: string;
  readonly dockerImage: string;
  readonly mode: SandboxMode;
  readonly keep: boolean;
  /** Root of the temp folder (work + fake HOME + tmp). */
  readonly rootDir: string;
  /** The copied repository lives here. All tool paths are relative to this. */
  readonly workdir: string;
  readonly home: string;
  readonly tmp: string;

  constructor(sourceRepo: string, options: SandboxOptions = {}) {
    const source = path.resolve(sourceRepo);
    if (!existsSync(source) || !statSync(source).isDirectory()) {
      throw new SandboxError(`repo is not a directory: ${source}`);
    }
    this.source = source;
    this.dockerImage =
      options.dockerImage || process.env.SANDBOX_DOCKER_IMAGE || DEFAULT_DOCKER_IMAGE;
    this.mode = chooseMode(options.preferDocker !== false, this.dockerImage);
    this.keep = Boolean(options.keep);
    this.rootDir = mkdtempSync(path.join(os.tmpdir(), "bugfix-"));
    this.workdir = path.join(this.rootDir, "work");
    this.home = path.join(this.rootDir, "home");
    this.tmp = path.join(this.rootDir, "tmp");
    mkdirSync(this.home);
    mkdirSync(this.tmp);
    cpSync(source, this.workdir, {
      recursive: true,
      dereference: true,
      filter: (src) => shouldCopy(src),
    });
  }

  /**
   * Resolve a repo-relative path, rejecting ".." escapes and absolute paths
   * so tools cannot wander outside the copied tree by accident.
   */
  resolve(relPath: string): string {
    if (!relPath || relPath.trim() === "") {
      throw new SandboxError("path must not be empty");
    }
    if (path.isAbsolute(relPath)) {
      throw new SandboxError(`absolute paths are not allowed: ${relPath}`);
    }
    const root = path.resolve(this.workdir);
    const target = path.resolve(root, relPath);
    const rel = path.relative(root, target);
    if (rel.startsWith("..") || path.isAbsolute(rel)) {
      throw new SandboxError(`path escapes sandbox: ${relPath}`);
    }
    return target;
  }

  /** Environment passed to commands: a short allow-list, no API keys. */
  scrubbedEnv(): Record<string, string> {
    const env: Record<string, string> = {};
    for (const key of SAFE_ENV_KEYS) {
      const value = process.env[key];
      if (value !== undefined) env[key] = value;
    }
    env.HOME = this.home;
    env.TMPDIR = this.tmp;
    env.TMP = this.tmp;
    env.TEMP = this.tmp;
    return env;
  }

  /** The `node` binary to invoke *inside* the sandbox. */
  nodeBinary(): string {
    return this.mode === "docker" ? "node" : process.execPath;
  }

  async run(argv: string[], timeoutSec = 30): Promise<CommandResult> {
    if (!argv.length) throw new SandboxError("command must not be empty");
    if (this.mode === "docker") return this.runDocker(argv, timeoutSec);
    return this.runSubprocess(argv, timeoutSec);
  }

  private async runSubprocess(argv: string[], timeoutSec: number): Promise<CommandResult> {
    return waitForProcess(
      spawn(argv[0]!, argv.slice(1), {
        cwd: this.workdir,
        env: this.scrubbedEnv(),
        stdio: ["ignore", "pipe", "pipe"],
        // New process group so a timeout can kill children too (e.g. a test runner).
        detached: true,
      }),
      timeoutSec,
    );
  }

  private async runDocker(argv: string[], timeoutSec: number): Promise<CommandResult> {
    const cmd = [
      "docker",
      "run",
      "--rm",
      "--network",
      "none",
      "--cpus",
      "1",
      "--memory",
      "256m",
      "--pids-limit",
      "64",
      "-v",
      `${this.workdir}:/work:rw`,
      "-w",
      "/work",
    ];
    if (typeof process.getuid === "function" && typeof process.getgid === "function") {
      cmd.push("--user", `${process.getuid()}:${process.getgid()}`);
    }
    cmd.push(this.dockerImage, ...argv);
    return waitForProcess(
      spawn(cmd[0]!, cmd.slice(1), {
        stdio: ["ignore", "pipe", "pipe"],
        detached: true,
      }),
      timeoutSec,
    );
  }

  close(): void {
    if (this.keep) return;
    rmSync(this.rootDir, { recursive: true, force: true });
  }
}

async function waitForProcess(child: ChildProcess, timeoutSec: number): Promise<CommandResult> {
  const t0 = performance.now();
  let output = "";
  child.stdout?.setEncoding("utf8");
  child.stderr?.setEncoding("utf8");
  child.stdout?.on("data", (chunk: string) => {
    output += chunk;
  });
  child.stderr?.on("data", (chunk: string) => {
    output += chunk;
  });

  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    killGroup(child);
  }, timeoutSec * 1000);

  const exitCode: number = await new Promise((resolve) => {
    child.on("error", (err) => {
      output += `failed to start command: ${err.message}\n`;
      resolve(127);
    });
    child.on("close", (code) => {
      resolve(code ?? (timedOut ? -1 : 1));
    });
  });
  clearTimeout(timer);

  if (timedOut) {
    // Give the process a moment to actually die so we can gather leftover output.
    await delay(50);
    return {
      exitCode: -1,
      output: `TIMEOUT after ${timeoutSec}s\n${output}`,
      timedOut: true,
      durationMs: performance.now() - t0,
    };
  }
  return {
    exitCode,
    output,
    timedOut: false,
    durationMs: performance.now() - t0,
  };
}

function killGroup(child: ChildProcess): void {
  if (child.pid) {
    try {
      // Negative PID = "this process group" (works because we used detached: true).
      process.kill(-child.pid, "SIGKILL");
      return;
    } catch {
      // Fall through and try a direct kill.
    }
  }
  try {
    child.kill("SIGKILL");
  } catch {
    // Already gone.
  }
}

