import { DEFAULTS } from "./defaults.ts";
import { parseEnv } from "./env.ts";
import { parseConfigText } from "./file.ts";
import { deepMerge } from "./merge.ts";
import type { Config, ConfigOverrides } from "./types.ts";
import { validate } from "./validate.ts";

export interface LoadOptions {
  /** Contents of a JSON config file, if any. */
  fileText?: string;
  /** Environment variables to read overrides from. */
  env?: Record<string, string | undefined>;
  /** Highest-priority overrides, e.g. from the current request. */
  overrides?: ConfigOverrides;
}

/**
 * Build the final config. Priority, lowest to highest:
 * defaults, config file, environment, explicit overrides.
 */
export function loadConfig(options: LoadOptions = {}): Config {
  let config: Config = DEFAULTS;
  config = deepMerge(config, parseConfigText(options.fileText));
  config = deepMerge(config, parseEnv(options.env ?? {}));
  config = deepMerge(config, options.overrides ?? {});
  return validate(config);
}
