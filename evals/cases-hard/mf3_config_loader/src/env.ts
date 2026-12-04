import type { ConfigOverrides } from "./types.ts";

/**
 * Read overrides from environment variables such as APP_SERVER_PORT=8080 or
 * APP_FEATURES_BETA=true. Unknown variables are ignored.
 */
export function parseEnv(env: Record<string, string | undefined>, prefix = "APP_"): ConfigOverrides {
  const out: ConfigOverrides = {};
  const port = env[`${prefix}SERVER_PORT`];
  if (port !== undefined) out.server = { ...out.server, port: Number(port) };
  const host = env[`${prefix}SERVER_HOST`];
  if (host !== undefined) out.server = { ...out.server, host };
  const beta = env[`${prefix}FEATURES_BETA`];
  if (beta !== undefined) out.features = { ...out.features, beta: beta === "true" };
  const uploads = env[`${prefix}FEATURES_MAX_UPLOADS`];
  if (uploads !== undefined) out.features = { ...out.features, maxUploads: Number(uploads) };
  const tags = env[`${prefix}TAGS`];
  if (tags !== undefined) out.tags = tags.split(",").map((t) => t.trim()).filter(Boolean);
  return out;
}
