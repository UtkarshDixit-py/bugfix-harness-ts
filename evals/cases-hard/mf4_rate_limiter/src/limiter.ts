import { TokenBucket } from "./bucket.ts";
import type { Clock } from "./clock.ts";
import { checkConfig, type LimiterConfig } from "./config.ts";
import { Metrics } from "./metrics.ts";
import { perSecond } from "./units.ts";
import { getOrCreate } from "./util/map.ts";

/** One token bucket per client key (for example an API key or an IP address). */
export class KeyedLimiter {
  readonly metrics = new Metrics();
  private buckets = new Map<string, TokenBucket>();
  private config: LimiterConfig;
  private clock: Clock;

  constructor(config: LimiterConfig, clock: Clock) {
    this.config = checkConfig(config);
    this.clock = clock;
  }

  /** Should this client's request go through right now? */
  allow(key: string): boolean {
    const bucket = getOrCreate(
      this.buckets,
      key,
      () => new TokenBucket(this.config.burst, perSecond(this.config.requestsPerSecond), this.clock),
    );
    const ok = bucket.tryTake(1);
    this.metrics.record(ok);
    return ok;
  }

  /** How many requests this client could send right now. */
  remaining(key: string): number {
    const bucket = this.buckets.get(key);
    return bucket ? bucket.available() : this.config.burst;
  }
}
