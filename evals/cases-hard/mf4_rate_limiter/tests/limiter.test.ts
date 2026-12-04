import { test } from "node:test";
import assert from "node:assert/strict";
import { ManualClock } from "../src/clock.ts";
import { KeyedLimiter } from "../src/limiter.ts";

function makeLimiter() {
  const clock = new ManualClock(1_000);
  const limiter = new KeyedLimiter({ requestsPerSecond: 5, burst: 5 }, clock);
  return { clock, limiter };
}

function drain(limiter: KeyedLimiter, key: string): number {
  let n = 0;
  while (limiter.allow(key) && n < 1000) n += 1;
  return n;
}

test("a fresh client may burst up to the burst size, then is denied", () => {
  const { limiter } = makeLimiter();
  assert.equal(drain(limiter, "a"), 5);
  assert.equal(limiter.allow("a"), false);
});

test("clients are limited independently", () => {
  const { limiter } = makeLimiter();
  drain(limiter, "a");
  assert.equal(limiter.allow("b"), true);
});

test("after one second a drained client gets 5 more requests", () => {
  const { clock, limiter } = makeLimiter();
  drain(limiter, "a");
  clock.advance(1000);
  assert.equal(drain(limiter, "a"), 5);
});

test("a trickle is allowed at the sustained rate: 1 request per 200ms", () => {
  const { clock, limiter } = makeLimiter();
  drain(limiter, "a");
  clock.advance(200);
  assert.equal(limiter.allow("a"), true);
  assert.equal(limiter.allow("a"), false);
  clock.advance(199);
  assert.equal(limiter.allow("a"), false);
  clock.advance(1);
  assert.equal(limiter.allow("a"), true);
});

test("a long quiet spell never lets through more than the burst size", () => {
  const { clock, limiter } = makeLimiter();
  drain(limiter, "a");
  clock.advance(60 * 60 * 1000);
  assert.equal(limiter.remaining("a"), 5);
  assert.equal(drain(limiter, "a"), 5);
});

test("metrics count allowed and denied requests", () => {
  const { limiter } = makeLimiter();
  drain(limiter, "a");
  assert.equal(limiter.metrics.allowed, 5);
  assert.equal(limiter.metrics.denied, 1);
  assert.equal(limiter.metrics.denyRatio(), 1 / 6);
});

test("bad config is rejected", () => {
  assert.throws(() => new KeyedLimiter({ requestsPerSecond: 0, burst: 5 }, new ManualClock()), /requestsPerSecond/);
  assert.throws(() => new KeyedLimiter({ requestsPerSecond: 5, burst: 0 }, new ManualClock()), /burst/);
});
