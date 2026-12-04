import type { Player } from "./player.ts";

/** Total points across all of a player's rounds. */
export function scoreOf(player: Player): number {
  return player.rounds.reduce((sum, points) => sum + points, 0);
}
