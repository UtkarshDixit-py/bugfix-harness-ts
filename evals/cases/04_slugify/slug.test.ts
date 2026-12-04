import { test } from "node:test";
import assert from "node:assert/strict";
import { slugify } from "./slug.ts";

test("basic words", () => {
  assert.equal(slugify("Hello World"), "hello-world");
});

test("collapses punctuation and whitespace", () => {
  assert.equal(slugify("  Foo   Bar!! "), "foo-bar");
});

test("already slugged", () => {
  assert.equal(slugify("Already-slugged"), "already-slugged");
});

test("empty", () => {
  assert.equal(slugify(""), "");
});
