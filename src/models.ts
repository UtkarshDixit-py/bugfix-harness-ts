/**
 * Talk to a language model (or a fake one used in tests).
 *
 * The real client sends an HTTP request to any OpenAI-compatible
 * /chat/completions endpoint. Defaults point at OpenCode Go.
 *
 * ScriptedModel is a stand-in that returns answers you wrote ahead of time,
 * so we can test the rest of the harness without an API key.
 */

import { randomUUID } from "node:crypto";

export const DEFAULT_BASE_URL = "https://opencode.ai/inference/go/openai/v1";
export const DEFAULT_MODEL = "deepseek-v4.1-flash";
// Other OpenCode Go model ids you can set via MODEL_NAME, among others:
//   deepseek-v4-pro, glm-5.x, kimi-k*

/** Something went wrong talking to the model endpoint, or the reply was malformed. */
export class ModelError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ModelError";
  }
}

/** One tool the model wants us to run, e.g. "read this file". */
export type ToolCall = {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
};

/** Token counts, when the server includes them. */
export type Usage = {
  prompt_tokens: number | null;
  completion_tokens: number | null;
  total_tokens: number | null;
};

export function usageFromApi(payload: unknown): Usage | null {
  if (!payload || typeof payload !== "object") return null;
  const rec = payload as Record<string, unknown>;
  if (
    !("prompt_tokens" in rec) &&
    !("completion_tokens" in rec) &&
    !("total_tokens" in rec)
  ) {
    return null;
  }
  return {
    prompt_tokens: asInt(rec.prompt_tokens),
    completion_tokens: asInt(rec.completion_tokens),
    total_tokens: asInt(rec.total_tokens),
  };
}

function asInt(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const n = Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : null;
}

/**
 * Prefer an explicit key, then OPENCODE_API_KEY, then MODEL_API_KEY.
 * Returns an empty string if none of those are set.
 */
export function resolveApiKey(apiKey?: string): string {
  if (apiKey) return apiKey;
  return process.env.OPENCODE_API_KEY || process.env.MODEL_API_KEY || "";
}

/**
 * One reply from the model. `reasoning_content` is the model's private
 * scratch work (some servers send it). We store it in the trace, but we
 * do NOT send it back in the next message — only `content` and `tool_calls`.
 */
export type ModelResponse = {
  content: string | null;
  tool_calls: ToolCall[];
  usage: Usage | null;
  reasoning_content: string | null;
  raw?: unknown;
};

/** Turn a model reply into a chat message we can append to the conversation. */
export function toAssistantMessage(response: ModelResponse): ChatMessage {
  const message: ChatMessage = {
    role: "assistant",
    content: response.content,
  };
  if (response.tool_calls.length > 0) {
    message.tool_calls = response.tool_calls.map((tc) => ({
      id: tc.id,
      type: "function" as const,
      function: {
        name: tc.name,
        arguments: JSON.stringify(tc.arguments),
      },
    }));
  }
  return message;
}

/** A single turn in the chat (system, user, assistant, or tool result). */
export type ChatMessage = {
  role: "system" | "user" | "assistant" | "tool";
  content?: string | null;
  tool_calls?: AssistantToolCall[];
  tool_call_id?: string;
};

export type AssistantToolCall = {
  id: string;
  type: "function";
  function: { name: string; arguments: string };
};

export type ToolChoice = "auto" | "none" | "required" | Record<string, unknown>;

/**
 * Anything we can call like a model: the live HTTP client, or ScriptedModel.
 * `complete` is async because a real request goes over the network.
 */
export type ModelClient = {
  complete(
    messages: ChatMessage[],
    tools?: unknown[] | null,
    toolChoice?: ToolChoice | null,
  ): Promise<ModelResponse>;
};

/** Parse the "arguments" field of a tool call (JSON string or already an object). */
export function parseToolArguments(raw: unknown): Record<string, unknown> {
  if (raw === null || raw === undefined || raw === "") return {};
  if (typeof raw === "object" && !Array.isArray(raw)) {
    return raw as Record<string, unknown>;
  }
  if (typeof raw !== "string") {
    throw new ModelError(
      `tool arguments must be a JSON string or object, got ${typeof raw}`,
    );
  }
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch (err) {
    throw new ModelError(`tool arguments are not valid JSON: ${(err as Error).message}`);
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new ModelError("tool arguments JSON must be an object");
  }
  return value as Record<string, unknown>;
}

export type OpenAICompatOptions = {
  apiKey?: string;
  baseUrl?: string;
  model?: string;
  timeoutMs?: number;
  /** Sent as the x-opencode-session header. A UUID is generated if omitted. */
  sessionId?: string;
};

/**
 * HTTP client for an OpenAI-compatible chat/tool-calling endpoint.
 *
 * Configuration (constructor options override environment variables):
 *   OPENCODE_API_KEY or MODEL_API_KEY  – bearer token (required)
 *   MODEL_BASE_URL                     – default: OpenCode Go
 *   MODEL_NAME                         – default: deepseek-v4.1-flash
 *   MODEL_TIMEOUT                      – seconds (default 120)
 *   OPENCODE_SESSION                   – optional stable session id
 */
export class OpenAICompatModel implements ModelClient {
  readonly apiKey: string;
  readonly baseUrl: string;
  readonly model: string;
  readonly timeoutMs: number;
  readonly sessionId: string;

  constructor(options: OpenAICompatOptions = {}) {
    this.apiKey = resolveApiKey(options.apiKey);
    if (!this.apiKey) {
      throw new ModelError(
        "No API key set. Export OPENCODE_API_KEY (or MODEL_API_KEY), or use ScriptedModel for tests.",
      );
    }
    this.baseUrl = (
      options.baseUrl ||
      process.env.MODEL_BASE_URL ||
      DEFAULT_BASE_URL
    ).replace(/\/+$/, "");
    this.model = options.model || process.env.MODEL_NAME || DEFAULT_MODEL;
    if (options.timeoutMs !== undefined) {
      this.timeoutMs = options.timeoutMs;
    } else {
      const seconds = Number(process.env.MODEL_TIMEOUT ?? "120");
      this.timeoutMs = seconds * 1000;
    }
    this.sessionId =
      options.sessionId ||
      process.env.OPENCODE_SESSION ||
      process.env.MODEL_SESSION ||
      randomUUID();
  }

  async complete(
    messages: ChatMessage[],
    tools?: unknown[] | null,
    toolChoice: ToolChoice | null = "auto",
  ): Promise<ModelResponse> {
    const body: Record<string, unknown> = { model: this.model, messages };
    // Only send tool_choice when we actually provided tools.
    if (tools && tools.length > 0) {
      body.tools = tools;
      if (toolChoice !== null) body.tool_choice = toolChoice;
    }
    const url = `${this.baseUrl}/chat/completions`;
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${this.apiKey}`,
      "User-Agent": "bugfix-harness-ts/0.1",
    };
    if (this.sessionId) headers["x-opencode-session"] = this.sessionId;

    // One deadline covers both the TCP/headers wait and reading the body.
    // AbortSignal alone is not enough: in the live eval, a few hung OpenCode
    // requests sat past MODEL_TIMEOUT (default 120s) for 5–9 minutes, then
    // failed with "fetch failed". A Promise.race backstop rejects at the
    // deadline even if abort() is ignored by the runtime or a proxy.
    const ac = new AbortController();
    const deadline = Date.now() + this.timeoutMs;
    const timeoutMessage = `request to ${url} timed out after ${this.timeoutMs}ms`;
    const timer = setTimeout(() => ac.abort(), this.timeoutMs);

    const withDeadline = <T>(p: Promise<T>): Promise<T> =>
      new Promise<T>((resolve, reject) => {
        const ms = Math.max(0, deadline - Date.now());
        const t = setTimeout(() => {
          ac.abort();
          reject(new ModelError(timeoutMessage));
        }, ms);
        p.then(
          (v) => {
            clearTimeout(t);
            resolve(v);
          },
          (e) => {
            clearTimeout(t);
            reject(e);
          },
        );
      });

    try {
      const response = await withDeadline(
        fetch(url, {
          method: "POST",
          headers,
          body: JSON.stringify(body),
          signal: ac.signal,
        }),
      );
      const text = await withDeadline(response.text());
      if (!response.ok) {
        throw new ModelError(`HTTP ${response.status} from ${url}: ${text.slice(0, 2000)}`);
      }
      let payload: unknown;
      try {
        payload = JSON.parse(text);
      } catch {
        throw new ModelError(`unexpected non-JSON response from ${url}: ${text.slice(0, 500)}`);
      }
      return this.parsePayload(payload);
    } catch (err) {
      if (err instanceof ModelError) throw err;
      const name = (err as Error).name;
      if (name === "AbortError" || name === "TimeoutError") {
        throw new ModelError(timeoutMessage);
      }
      throw new ModelError(`request to ${url} failed: ${(err as Error).message}`);
    } finally {
      clearTimeout(timer);
    }
  }

  private parsePayload(payload: unknown): ModelResponse {
    const rec = payload as {
      choices?: Array<{ message?: Record<string, unknown> }>;
      usage?: unknown;
    };
    const message = rec?.choices?.[0]?.message;
    if (!message || typeof message !== "object") {
      throw new ModelError(`unexpected response shape: ${JSON.stringify(payload)}`);
    }
    const toolCalls: ToolCall[] = [];
    const rawCalls = (message.tool_calls as unknown[]) || [];
    rawCalls.forEach((raw, i) => {
      try {
        const entry = raw as {
          id?: string;
          function?: { name?: string; arguments?: unknown };
        };
        const fn = entry.function;
        if (!fn?.name) throw new Error("missing function.name");
        toolCalls.push({
          id: String(entry.id || `call_${i}`),
          name: fn.name,
          arguments: parseToolArguments(fn.arguments),
        });
      } catch (err) {
        throw new ModelError(
          `malformed tool_call entry: ${JSON.stringify(raw)} (${(err as Error).message})`,
        );
      }
    });
    let reasoning = message.reasoning_content;
    if (reasoning !== undefined && reasoning !== null && typeof reasoning !== "string") {
      reasoning = String(reasoning);
    }
    const content = message.content;
    return {
      content: typeof content === "string" ? content : content == null ? null : String(content),
      tool_calls: toolCalls,
      usage: usageFromApi(rec.usage),
      reasoning_content: (reasoning as string | undefined) || null,
      raw: payload,
    };
  }
}

/** One step in a ScriptedModel: a full response, a short object, or a function. */
export type ScriptItem =
  | ModelResponse
  | ScriptItemObject
  | ((messages: ChatMessage[], tools?: unknown[] | null) => ModelResponse | Promise<ModelResponse>);

export type ScriptItemObject = {
  content?: string | null;
  tool_calls?: Array<ToolCall | { id?: string; name: string; arguments?: Record<string, unknown> }>;
  usage?: Usage | Record<string, number>;
  reasoning_content?: string | null;
};

/**
 * A fake model that returns a pre-written list of replies, in order.
 * When the list runs out it "calls" finish with success=false, so the
 * agent loop can end cleanly instead of hanging.
 */
export class ScriptedModel implements ModelClient {
  readonly script: ScriptItem[];
  index = 0;

  constructor(script: ScriptItem[] = []) {
    this.script = [...script];
  }

  async complete(
    messages: ChatMessage[],
    tools?: unknown[] | null,
    _toolChoice?: ToolChoice | null,
  ): Promise<ModelResponse> {
    if (this.index >= this.script.length) {
      this.index += 1;
      return {
        content: "script exhausted",
        tool_calls: [
          {
            id: "script_exhausted",
            name: "finish",
            arguments: {
              summary: "ScriptedModel has no more responses.",
              success: false,
            },
          },
        ],
        usage: null,
        reasoning_content: null,
      };
    }
    const item = this.script[this.index];
    this.index += 1;
    const resolved = typeof item === "function" ? await item(messages, tools) : item;
    return normalizeScriptItem(resolved, this.index);
  }
}

function normalizeScriptItem(item: ModelResponse | ScriptItemObject, callIndex: number): ModelResponse {
  if ("tool_calls" in item && Array.isArray(item.tool_calls) && isModelResponse(item)) {
    return item;
  }
  const obj = item as ScriptItemObject;
  const toolCalls: ToolCall[] = (obj.tool_calls || []).map((tc, i) => {
    if ("name" in tc && "id" in tc && "arguments" in tc && typeof (tc as ToolCall).id === "string") {
      return tc as ToolCall;
    }
    const short = tc as { id?: string; name: string; arguments?: Record<string, unknown> };
    return {
      id: short.id || `script_${callIndex}_${i}`,
      name: short.name,
      arguments: { ...(short.arguments || {}) },
    };
  });
  let usage: Usage | null = null;
  if (obj.usage) {
    usage = usageFromApi(obj.usage) ?? (obj.usage as Usage);
  }
  return {
    content: obj.content ?? null,
    tool_calls: toolCalls,
    usage,
    reasoning_content: obj.reasoning_content ?? null,
  };
}

function isModelResponse(item: ModelResponse | ScriptItemObject): item is ModelResponse {
  return (
    "tool_calls" in item &&
    Array.isArray(item.tool_calls) &&
    "usage" in item &&
    "reasoning_content" in item &&
    // ScriptItemObject may also have these; treat a fully-formed ToolCall list + usage key as a response
    (item as ModelResponse).tool_calls.every(
      (tc) => typeof (tc as ToolCall).id === "string" && typeof (tc as ToolCall).name === "string",
    )
  );
}

/** Shorthand for a scripted reply that makes a single tool call. */
export function responseWithTool(
  name: string,
  args: Record<string, unknown> = {},
  options: { callId?: string; content?: string | null } = {},
): ModelResponse {
  return {
    content: options.content ?? null,
    tool_calls: [
      {
        id: options.callId || `call_${name}`,
        name,
        arguments: args,
      },
    ],
    usage: null,
    reasoning_content: null,
  };
}
