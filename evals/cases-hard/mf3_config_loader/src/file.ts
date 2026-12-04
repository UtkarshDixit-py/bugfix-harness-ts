import type { ConfigOverrides } from "./types.ts";

/** Parse the text of a JSON config file into overrides. */
export function parseConfigText(text: string | undefined): ConfigOverrides {
  if (text === undefined || text.trim() === "") return {};
  const parsed: unknown = JSON.parse(text);
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new Error("config file must contain a JSON object");
  }
  return parsed as ConfigOverrides;
}
