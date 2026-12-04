import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

export const TINY_SOURCE = `export function add(a: number, b: number): number {
  return a - b;
}
`;

export const TINY_TEST = `import { test } from "node:test";
import assert from "node:assert/strict";
import { add } from "./add.ts";

test("adds two numbers", () => {
  assert.equal(add(2, 3), 5);
});
`;

export const TINY_ISSUE = "add(a, b) should return the sum, but it subtracts.\n";

export function writeTinyRepo(root: string): string {
  const repo = path.join(root, "repo");
  mkdirSync(repo, { recursive: true });
  writeFileSync(path.join(repo, "package.json"), '{ "type": "module" }\n');
  writeFileSync(path.join(repo, "add.ts"), TINY_SOURCE);
  writeFileSync(path.join(repo, "add.test.ts"), TINY_TEST);
  writeFileSync(path.join(repo, "issue.md"), TINY_ISSUE);
  return repo;
}
