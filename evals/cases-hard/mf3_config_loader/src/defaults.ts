import type { Config } from "./types.ts";

/** The settings used when nothing else says otherwise. */
export const DEFAULTS: Config = {
  server: { host: "localhost", port: 3000 },
  features: { beta: false, maxUploads: 5 },
  tags: ["default"],
};
