import type { Params } from "./types.ts";

/** Decode one path value. Malformed escapes are left as they are. */
export function decodeParam(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

/** Pair parameter names with the (decoded) values captured by the regex. */
export function buildParams(keys: string[], values: string[]): Params {
  const params: Params = {};
  keys.forEach((key, i) => {
    params[key] = decodeParam(values[i] ?? "");
  });
  return params;
}
