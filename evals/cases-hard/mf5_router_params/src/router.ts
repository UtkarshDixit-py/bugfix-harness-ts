import { NotFoundError } from "./errors.ts";
import { buildParams } from "./params.ts";
import { compilePattern, type CompiledPattern } from "./pattern.ts";
import { parseQuery } from "./query.ts";
import type { Handler, Route } from "./types.ts";

interface CompiledRoute extends Route {
  compiled: CompiledPattern;
}

export class Router {
  private routes: CompiledRoute[] = [];

  add(method: string, pattern: string, handler: Handler): this {
    this.routes.push({ method: method.toUpperCase(), pattern, handler, compiled: compilePattern(pattern) });
    return this;
  }

  get(pattern: string, handler: Handler): this {
    return this.add("GET", pattern, handler);
  }

  /** Find the first matching route for a request and run its handler. */
  handle(method: string, url: string): unknown {
    const [path = "", search = ""] = url.split("?");
    const wanted = method.toUpperCase();
    for (const route of this.routes) {
      if (route.method !== wanted) continue;
      const m = route.compiled.regex.exec(path);
      if (!m) continue;
      return route.handler(buildParams(route.compiled.keys, m.slice(1)), parseQuery(search));
    }
    throw new NotFoundError(wanted, path);
  }
}
