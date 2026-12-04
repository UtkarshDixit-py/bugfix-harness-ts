import type { RankedPlayer } from "./player.ts";

/** Render the leaderboard as plain text, one player per line. */
export function renderBoard(board: RankedPlayer[]): string {
  return board.map((p) => `${String(p.rank).padStart(2, " ")}. ${p.name} (${p.score})`).join("\n");
}
