import type { Page } from "./types.ts";

/** Cut one page (1-based) out of a list. Pages past the end are empty. */
export function paginate<T>(items: T[], page: number, pageSize: number): Page<T> {
  if (!Number.isInteger(page) || page < 1) throw new Error("page must be an integer >= 1");
  if (!Number.isInteger(pageSize) || pageSize < 1) throw new Error("pageSize must be an integer >= 1");
  const start = (page - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    page,
    pageSize,
    total: items.length,
    pageCount: Math.max(1, Math.ceil(items.length / pageSize)),
  };
}
