import { afterEach, describe, expect, it } from "vitest";
import {
  DEFAULT_BASE_URL,
  DEFAULT_MODEL,
  ModelError,
  OpenAICompatModel,
  ScriptedModel,
  parseToolArguments,
  resolveApiKey,
  responseWithTool,
  toAssistantMessage,
  type Usage,
} from "../src/models.ts";

describe("parseToolArguments", () => {
  it("accepts empty, objects, and JSON strings", () => {
    expect(parseToolArguments("")).toEqual({});
    expect(parseToolArguments({ x: 1 })).toEqual({ x: 1 });
    expect(parseToolArguments('{"path": "a.ts"}')).toEqual({ path: "a.ts" });
  });

  it("rejects invalid JSON and non-objects", () => {
    expect(() => parseToolArguments("{")).toThrow(ModelError);
    expect(() => parseToolArguments("{")).toThrow(/not valid JSON/);
    expect(() => parseToolArguments("[1, 2]")).toThrow(/must be an object/);
  });
});

describe("ScriptedModel", () => {
  it("returns replies in order, then finishes when the script runs out", async () => {
    const model = new ScriptedModel([
      responseWithTool("list_files", { path: "." }),
      { content: "thinking", reasoning_content: "hmm", tool_calls: [] },
    ]);
    const first = await model.complete([]);
    expect(first.tool_calls[0]!.name).toBe("list_files");
    const second = await model.complete([]);
    expect(second.content).toBe("thinking");
    expect(second.reasoning_content).toBe("hmm");
    // Reasoning is recorded on the response but omitted from the loop message.
    expect("reasoning_content" in toAssistantMessage(second)).toBe(false);
    const exhausted = await model.complete([]);
    expect(exhausted.tool_calls[0]!.name).toBe("finish");
    expect(exhausted.tool_calls[0]!.arguments.success).toBe(false);
  });
});

describe("resolveApiKey", () => {
  const keys = ["OPENCODE_API_KEY", "MODEL_API_KEY"] as const;
  const saved: Record<string, string | undefined> = {};

  afterEach(() => {
    for (const k of keys) {
      if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
  });

  it("prefers an explicit key, then OPENCODE_API_KEY, then MODEL_API_KEY", () => {
    for (const k of keys) saved[k] = process.env[k];
    delete process.env.OPENCODE_API_KEY;
    delete process.env.MODEL_API_KEY;
    expect(resolveApiKey()).toBe("");
    process.env.MODEL_API_KEY = "model-key";
    expect(resolveApiKey()).toBe("model-key");
    process.env.OPENCODE_API_KEY = "opencode-key";
    expect(resolveApiKey()).toBe("opencode-key");
    expect(resolveApiKey("explicit")).toBe("explicit");
  });
});

describe("OpenAICompatModel", () => {
  const saved: Record<string, string | undefined> = {};
  const envKeys = ["OPENCODE_API_KEY", "MODEL_BASE_URL", "MODEL_NAME"] as const;

  afterEach(() => {
    for (const k of envKeys) {
      if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
  });

  it("uses OpenCode Go defaults and records reasoning_content", async () => {
    for (const k of envKeys) saved[k] = process.env[k];
    process.env.OPENCODE_API_KEY = "test-key";
    delete process.env.MODEL_BASE_URL;
    delete process.env.MODEL_NAME;

    const captured: {
      url?: string;
      body?: Record<string, unknown>;
      headers?: Headers;
    } = {};

    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (input, init) => {
      captured.url = String(input);
      captured.body = JSON.parse(String(init?.body));
      captured.headers = new Headers(init?.headers);
      return new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                role: "assistant",
                content: null,
                reasoning_content: "let me think",
                tool_calls: [
                  {
                    id: "c1",
                    type: "function",
                    function: { name: "list_files", arguments: '{"path": "."}' },
                  },
                ],
              },
            },
          ],
          usage: { prompt_tokens: 10, completion_tokens: 4, total_tokens: 14 },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    };

    try {
      const model = new OpenAICompatModel({ sessionId: "session-123" });
      expect(model.baseUrl).toBe(DEFAULT_BASE_URL);
      expect(model.model).toBe(DEFAULT_MODEL);
      const response = await model.complete(
        [{ role: "user", content: "hi" }],
        [{ type: "function", function: { name: "list_files" } }],
        "auto",
      );
      expect(captured.url).toBe(`${DEFAULT_BASE_URL}/chat/completions`);
      expect(captured.body?.model).toBe(DEFAULT_MODEL);
      expect(captured.body?.tool_choice).toBe("auto");
      expect(captured.headers?.get("Authorization")).toBe("Bearer test-key");
      expect(captured.headers?.get("x-opencode-session")).toBe("session-123");
      expect(response.reasoning_content).toBe("let me think");
      expect(response.tool_calls[0]!.name).toBe("list_files");
      expect(response.tool_calls[0]!.arguments).toEqual({ path: "." });
      const usage: Usage = response.usage!;
      expect(usage).toEqual({
        prompt_tokens: 10,
        completion_tokens: 4,
        total_tokens: 14,
      });
      expect("reasoning_content" in toAssistantMessage(response)).toBe(false);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("throws a clear error when no key is set", () => {
    for (const k of ["OPENCODE_API_KEY", "MODEL_API_KEY"] as const) {
      saved[k] = process.env[k];
      delete process.env[k];
    }
    expect(() => new OpenAICompatModel()).toThrow(/No API key/);
  });
});
