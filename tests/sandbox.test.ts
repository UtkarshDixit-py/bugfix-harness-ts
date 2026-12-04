import { mkdirSync, mkdtempSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { Sandbox, SandboxError } from "../src/sandbox.ts";
import { writeTinyRepo } from "./helpers.ts";

const temps: string[] = [];
function tmp(): string {
  const dir = mkdtempSync(path.join(os.tmpdir(), "harness-test-"));
  temps.push(dir);
  return dir;
}

afterEach(() => {
  // Sandboxes clean themselves up unless keep=true; our tmp fixture dirs remain.
});

describe("Sandbox", () => {
  it("copies the repo and rejects path escapes", () => {
    const repo = writeTinyRepo(tmp());
    const box = new Sandbox(repo, { preferDocker: false });
    try {
      expect(box.resolve("add.ts")).toBe(path.resolve(box.workdir, "add.ts"));
      expect(() => box.resolve("../outside.ts")).toThrow(SandboxError);
      expect(() => box.resolve("../outside.ts")).toThrow(/escapes/);
      expect(() => box.resolve("/etc/passwd")).toThrow(/absolute/);
    } finally {
      box.close();
    }
  });

  it("does not leak API keys into the command environment", async () => {
    const previous = {
      MODEL_API_KEY: process.env.MODEL_API_KEY,
      OPENCODE_API_KEY: process.env.OPENCODE_API_KEY,
      AWS_SECRET_ACCESS_KEY: process.env.AWS_SECRET_ACCESS_KEY,
    };
    process.env.MODEL_API_KEY = "secret-model-key";
    process.env.OPENCODE_API_KEY = "secret-opencode-key";
    process.env.AWS_SECRET_ACCESS_KEY = "secret-aws";
    const repo = writeTinyRepo(tmp());
    const box = new Sandbox(repo, { preferDocker: false });
    try {
      const result = await box.run(
        [
          box.nodeBinary(),
          "-e",
          "console.log(process.env.MODEL_API_KEY || '');" +
            "console.log(process.env.OPENCODE_API_KEY || '');" +
            "console.log(process.env.AWS_SECRET_ACCESS_KEY || '');",
        ],
        10,
      );
      expect(result.exitCode).toBe(0);
      const leaked = result.output
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
      expect(leaked).toEqual([]);
      expect(result.output).not.toContain("secret");
    } finally {
      box.close();
      for (const [k, v] of Object.entries(previous)) {
        if (v === undefined) delete process.env[k];
        else process.env[k] = v;
      }
    }
  });

  it("times out a hung command", async () => {
    const repo = writeTinyRepo(tmp());
    const box = new Sandbox(repo, { preferDocker: false });
    try {
      const result = await box.run(
        [box.nodeBinary(), "-e", "setTimeout(() => {}, 10000)"],
        0.3,
      );
      expect(result.timedOut).toBe(true);
      expect(result.exitCode).toBe(-1);
      expect(result.output).toContain("TIMEOUT");
    } finally {
      box.close();
    }
  });

  it("rejects a missing repo", () => {
    const missing = path.join(tmp(), "nope");
    mkdirSync(tmp(), { recursive: true }); // ensure parent exists; missing itself does not
    expect(() => new Sandbox(missing, { preferDocker: false })).toThrow(/not a directory/);
  });
});
