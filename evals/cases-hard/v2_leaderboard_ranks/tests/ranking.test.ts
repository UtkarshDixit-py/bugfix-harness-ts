import { test } from "node:test";
import assert from "node:assert/strict";
import { renderBoard } from "../src/format.ts";
import type { Player } from "../src/player.ts";
import { rankPlayers } from "../src/ranking.ts";
import { addRound } from "../src/rounds.ts";

const p = (name: string, joinedAt: number, ...rounds: number[]): Player => ({ name, joinedAt, rounds });

test("higher totals rank higher; rounds are summed", () => {
  const board = rankPlayers([p("Ann", 1, 10, 20), p("Bob", 2, 50), p("Cy", 3, 5)]);
  assert.deepEqual(board, [
    { rank: 1, name: "Bob", score: 50 },
    { rank: 2, name: "Ann", score: 30 },
    { rank: 3, name: "Cy", score: 5 },
  ]);
});

test("tied players share a rank and the next rank skips (1, 2, 2, 4)", () => {
  const board = rankPlayers([p("Dee", 1, 70), p("Eve", 2, 80), p("Fay", 3, 90), p("Gus", 4, 80)]);
  assert.deepEqual(
    board.map((r) => [r.rank, r.name]),
    [
      [1, "Fay"],
      [2, "Eve"],
      [2, "Gus"],
      [4, "Dee"],
    ],
  );
});

test("tied players are alphabetical ignoring case, whatever their sign-up order", () => {
  const board = rankPlayers([p("zed", 1, 10), p("Amy", 99, 10), p("bob", 50, 10), p("Cat", 7, 10)]);
  assert.deepEqual(
    board.map((r) => r.name),
    ["Amy", "bob", "Cat", "zed"],
  );
  assert.deepEqual(new Set(board.map((r) => r.rank)), new Set([1]));
});

test("everyone tied at zero when nobody has played", () => {
  const board = rankPlayers([p("B", 1), p("A", 2)]);
  assert.deepEqual(
    board.map((r) => [r.rank, r.name, r.score]),
    [
      [1, "A", 0],
      [1, "B", 0],
    ],
  );
});

test("an empty board is empty", () => {
  assert.deepEqual(rankPlayers([]), []);
});

test("renderBoard prints rank, name and score", () => {
  const board = rankPlayers([p("Ann", 1, 3), p("Bo", 2, 3), p("Cy", 3, 1)]);
  assert.equal(renderBoard(board), " 1. Ann (3)\n 1. Bo (3)\n 3. Cy (1)");
});

test("addRound returns a new player and does not modify the old one", () => {
  const before = p("Ann", 1, 5);
  const after = addRound(before, 7);
  assert.deepEqual(before.rounds, [5]);
  assert.deepEqual(after.rounds, [5, 7]);
  assert.throws(() => addRound(before, -1), /non-negative/);
});
