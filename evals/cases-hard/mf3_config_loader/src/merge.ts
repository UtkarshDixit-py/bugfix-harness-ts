import { isPlainObject } from "./util/isPlainObject.ts";

/**
 * Merge `source` into `target`. Nested objects are merged key by key;
 * arrays and primitive values in `source` replace the ones in `target`.
 */
export function deepMerge<T extends object>(target: T, source: object): T {
  for (const [key, value] of Object.entries(source as Record<string, unknown>)) {
    if (value === undefined) continue;
    const current = (target as Record<string, unknown>)[key];
    if (isPlainObject(value) && isPlainObject(current)) {
      deepMerge(current, value);
    } else {
      (target as Record<string, unknown>)[key] = value;
    }
  }
  return target;
}
