/**
 * A simple event log written as JSONL (one JSON object per line).
 * We record every model call, every tool call, timings, and token usage
 * so you can replay what happened with `npx tsx src/show-trace.ts <file>`.
 */

import { createWriteStream, type WriteStream } from "node:fs";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { readFile } from "node:fs/promises";

export function utcNow(): string {
  return new Date().toISOString();
}

/**
 * Safety net: scrub anything that looks like a secret before it is written
 * to disk. We never log request headers ourselves, but error messages or
 * model output could in theory echo one, so every trace line goes through
 * this. It removes (1) the literal value of our API-key env vars and
 * (2) any "Bearer <token>" string.
 */
export function redactSecrets(text: string): string {
  let out = text;
  for (const name of ["OPENCODE_API_KEY", "MODEL_API_KEY"]) {
    const secret = process.env[name];
    // Very short values would redact innocent text, so only scrub real-looking keys.
    if (secret && secret.length >= 8) out = out.split(secret).join("[REDACTED]");
  }
  return out.replace(/Bearer\s+[A-Za-z0-9._~+/=-]+/gi, "Bearer [REDACTED]");
}

export class Tracer {
  readonly path: string;
  private stream: WriteStream;

  constructor(filePath: string) {
    this.path = filePath;
    mkdirSync(path.dirname(filePath), { recursive: true });
    // 'w' starts a fresh file for this run (we do not append to an old trace).
    this.stream = createWriteStream(filePath, { encoding: "utf8" });
  }

  event(event: string, fields: Record<string, unknown> = {}): void {
    const record = { ts: utcNow(), event, ...fields };
    this.stream.write(`${redactSecrets(JSON.stringify(record))}\n`);
  }

  async close(): Promise<void> {
    await new Promise<void>((resolve, reject) => {
      this.stream.end(() => resolve());
      this.stream.on("error", reject);
    });
  }
}

export async function loadEvents(filePath: string): Promise<Record<string, unknown>[]> {
  const text = await readFile(filePath, "utf8");
  const events: Record<string, unknown>[] = [];
  text.split(/\r?\n/).forEach((line, i) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      events.push(JSON.parse(trimmed) as Record<string, unknown>);
    } catch (err) {
      events.push({
        event: "decode_error",
        line: i + 1,
        error: (err as Error).message,
        raw: trimmed,
      });
    }
  });
  return events;
}
