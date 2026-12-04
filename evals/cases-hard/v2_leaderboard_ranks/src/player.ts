export interface Player {
  name: string;
  /** Sign-up time in milliseconds since the epoch. */
  joinedAt: number;
  /** Points scored in each round played. */
  rounds: number[];
}

export interface RankedPlayer {
  rank: number;
  name: string;
  score: number;
}
