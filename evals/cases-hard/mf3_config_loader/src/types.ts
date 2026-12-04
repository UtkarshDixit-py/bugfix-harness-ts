export interface Config {
  server: { host: string; port: number };
  features: { beta: boolean; maxUploads: number };
  tags: string[];
}

/** A partial config: any nested field may be left out. */
export type ConfigOverrides = {
  server?: Partial<Config["server"]>;
  features?: Partial<Config["features"]>;
  tags?: string[];
};
