import type { Clock } from "./clock.ts";
import { InvalidConfigError } from "./errors.ts";

/**
 * A token bucket. It starts full, holds at most `capacity` tokens, and gains
 * `ratePerMs` tokens for every millisecond that passes.
 */
export class TokenBucket {
  private tokens: number;
  private lastRefill: number;
  private readonly capacity: number;
  private readonly ratePerMs: number;
  private readonly clock: Clock;

  constructor(capacity: number, ratePerMs: number, clock: Clock) {
    if (capacity <= 0 || ratePerMs <= 0) throw new InvalidConfigError("capacity and rate must be positive");
    this.capacity = capacity;
    this.ratePerMs = ratePerMs;
    this.clock = clock;
    this.tokens = capacity;
    this.lastRefill = clock.now();
  }

  private refill(): void {
    const now = this.clock.now();
    const elapsed = now - this.lastRefill;
    this.tokens = Math.min(this.capacity, this.tokens + elapsed * this.ratePerMs);
    this.lastRefill = now;
  }

  /** Try to take `n` tokens. Returns true if there were enough. */
  tryTake(n = 1): boolean {
    this.refill();
    if (this.tokens >= n) {
      this.tokens -= n;
      return true;
    }
    return false;
  }

  /** Whole tokens currently available. */
  available(): number {
    this.refill();
    return Math.floor(this.tokens);
  }
}
