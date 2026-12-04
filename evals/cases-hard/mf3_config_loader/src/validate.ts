import type { Config } from "./types.ts";

/** Throw if the final config is not usable. */
export function validate(config: Config): Config {
  const { port } = config.server;
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`invalid port: ${port}`);
  }
  if (config.features.maxUploads < 0) throw new Error("maxUploads must not be negative");
  return config;
}
