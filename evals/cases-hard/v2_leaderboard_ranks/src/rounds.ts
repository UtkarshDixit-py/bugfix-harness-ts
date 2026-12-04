import type { Player } from "./player.ts";

/** Return a copy of the player with one more round recorded. */
export function addRound(player: Player, points: number): Player {
  if (!Number.isFinite(points) || points < 0) throw new Error("points must be a non-negative number");
  return { ...player, rounds: [...player.rounds, points] };
}
