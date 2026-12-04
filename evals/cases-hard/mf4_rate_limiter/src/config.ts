import { InvalidConfigError } from "./errors.ts";

export interface LimiterConfig {
  /** Sustained requests per second per client. */
  requestsPerSecond: number;
  /** Largest burst a client may send at once. */
  burst: number;
}

export function checkConfig(config: LimiterConfig): LimiterConfig {
  if (!(config.requestsPerSecond > 0)) throw new InvalidConfigError("requestsPerSecond must be > 0");
  if (!(config.burst >= 1)) throw new InvalidConfigError("burst must be >= 1");
  return config;
}
