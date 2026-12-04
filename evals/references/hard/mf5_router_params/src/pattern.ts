/**
 * Turn a route pattern such as "/files/:name.json" into a regular expression
 * plus the names of its parameters. A ":name" segment part matches one or more
 * characters that are not a slash. Everything else must match literally.
 */
export interface CompiledPattern {
  regex: RegExp;
  keys: string[];
}

export function compilePattern(pattern: string): CompiledPattern {
  const keys: string[] = [];
  const source = pattern.replace(/:([A-Za-z_][A-Za-z0-9_]*)|([^:]+)/g, (_m, key: string | undefined, literal: string | undefined) => {
    if (key) {
      keys.push(key);
      return "([^/]+)";
    }
    return (literal ?? "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  });
  return { regex: new RegExp(`^${source}/?$`), keys };
}
