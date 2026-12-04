import type { Player } from "./player.ts";

export interface Scored {
  player: Player;
  score: number;
}

/** Sort order for the leaderboard: best score first, then a stable tie-break. */
export function compareScored(a: Scored, b: Scored): number {
  if (a.score !== b.score) return b.score - a.score;
  return a.player.name.toLowerCase().localeCompare(b.player.name.toLowerCase());
}
