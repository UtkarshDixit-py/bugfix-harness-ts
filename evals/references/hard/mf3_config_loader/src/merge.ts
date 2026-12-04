import { isPlainObject } from "./util/isPlainObject.ts";

/** Copy a value deeply so the result shares no objects or arrays with the input. */
function clone<V>(value: V): V {
  if (Array.isArray(value)) return value.map(clone) as V;
  if (isPlainObject(value)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) out[k] = clone(v);
    return out as V;
  }
  return value;
}

/**
 * Merge `source` into a copy of `target` and return the copy; neither input is
 * changed. Nested objects are merged key by key; arrays and primitive values
 * in `source` replace the ones in `target`.
 */
export function deepMerge<T extends object>(target: T, source: object): T {
  const result = clone(target) as Record<string, unknown>;
  for (const [key, value] of Object.entries(source as Record<string, unknown>)) {
    if (value === undefined) continue;
    const current = result[key];
    if (isPlainObject(value) && isPlainObject(current)) {
      result[key] = deepMerge(current as object, value);
    } else {
      result[key] = clone(value);
    }
  }
  return result as T;
}
