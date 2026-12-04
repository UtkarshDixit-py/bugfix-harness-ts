import { test } from "node:test";
import assert from "node:assert/strict";
import { NotFoundError } from "../src/errors.ts";
import { Router } from "../src/router.ts";

const echo = (params: Record<string, string>, query: Record<string, string>) => ({ params, query });

test("static and parameterised routes", () => {
  const router = new Router().get("/users", () => "list").get("/users/:id", (p) => `user ${p.id}`);
  assert.equal(router.handle("GET", "/users"), "list");
  assert.equal(router.handle("GET", "/users/42"), "user 42");
  assert.equal(router.handle("GET", "/users/42/"), "user 42");
});

test("method must match and unknown paths throw NotFoundError", () => {
  const router = new Router().get("/users", () => "list");
  assert.throws(() => router.handle("POST", "/users"), NotFoundError);
  assert.throws(() => router.handle("GET", "/nope"), NotFoundError);
});

test("query strings are parsed", () => {
  const router = new Router().get("/s", echo);
  assert.deepEqual(router.handle("GET", "/s?a=1&b=two%20words&c=x+y"), {
    params: {},
    query: { a: "1", b: "two words", c: "x y" },
  });
});

test("a dot in a pattern matches only a literal dot", () => {
  const router = new Router().get("/files/:name.json", (p) => p.name);
  assert.equal(router.handle("GET", "/files/report.json"), "report");
  assert.throws(() => router.handle("GET", "/files/reportxjson"), NotFoundError);
});

test("other regex characters in a pattern are literal too", () => {
  const router = new Router().get("/v1+beta/(items)/:id", (p) => p.id);
  assert.equal(router.handle("GET", "/v1+beta/(items)/7"), "7");
  assert.throws(() => router.handle("GET", "/v1vbeta/items/7"), NotFoundError);
});

test("encoded characters in path values are decoded", () => {
  const router = new Router().get("/search/:term", (p) => p.term);
  assert.equal(router.handle("GET", "/search/rock%26roll"), "rock&roll");
  assert.equal(router.handle("GET", "/search/a%2Fb"), "a/b");
  assert.equal(router.handle("GET", "/search/100%25"), "100%");
  assert.equal(router.handle("GET", "/search/caf%C3%A9"), "café");
});

test("a malformed escape is passed through unchanged", () => {
  const router = new Router().get("/search/:term", (p) => p.term);
  assert.equal(router.handle("GET", "/search/50%"), "50%");
});
