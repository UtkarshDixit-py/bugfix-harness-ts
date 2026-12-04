import type { Player, RankedPlayer } from "./player.ts";
import { scoreOf } from "./scoring.ts";
import { compareScored, type Scored } from "./sort.ts";

/** Build the leaderboard for a set of players. */
export function rankPlayers(players: Player[]): RankedPlayer[] {
  const scored: Scored[] = players.map((player) => ({ player, score: scoreOf(player) }));
  scored.sort(compareScored);
  return scored.map((entry, index) => {
    // Tied players share the rank of the first player with that score.
    const firstWithScore = scored.findIndex((other) => other.score === entry.score);
    return {
      rank: firstWithScore === index ? index + 1 : firstWithScore + 1,
      name: entry.player.name,
      score: entry.score,
    };
  });
}
