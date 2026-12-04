import { test } from "node:test";
import assert from "node:assert/strict";
import { loadConfig } from "../src/loader.ts";

test("with no options we get the defaults", () => {
  assert.deepEqual(loadConfig(), {
    server: { host: "localhost", port: 3000 },
    features: { beta: false, maxUploads: 5 },
    tags: ["default"],
  });
});

test("priority is defaults < file < env < overrides", () => {
  const config = loadConfig({
    fileText: JSON.stringify({ server: { port: 4000, host: "file-host" }, features: { maxUploads: 9 } }),
    env: { APP_SERVER_PORT: "5000", APP_FEATURES_BETA: "true" },
    overrides: { server: { port: 6000 } },
  });
  assert.deepEqual(config, {
    server: { host: "file-host", port: 6000 },
    features: { beta: true, maxUploads: 9 },
    tags: ["default"],
  });
});

test("arrays are replaced, not merged", () => {
  const config = loadConfig({ env: { APP_TAGS: "a, b" }, overrides: { tags: ["z"] } });
  assert.deepEqual(config.tags, ["z"]);
});

test("invalid ports are rejected", () => {
  assert.throws(() => loadConfig({ overrides: { server: { port: 70000 } } }), /invalid port/);
});

test("a later call is not affected by an earlier call's overrides", () => {
  const first = loadConfig({ overrides: { server: { port: 9000 }, features: { beta: true } } });
  assert.equal(first.server.port, 9000);
  const second = loadConfig();
  assert.equal(second.server.port, 3000);
  assert.equal(second.features.beta, false);
});

test("a failed (invalid) call does not poison later calls", () => {
  assert.throws(() => loadConfig({ overrides: { server: { port: -1 } } }));
  assert.equal(loadConfig().server.port, 3000);
});

test("changing a returned config does not change what later calls get", () => {
  const first = loadConfig();
  first.tags.push("mutated");
  first.server.host = "elsewhere";
  const second = loadConfig();
  assert.deepEqual(second.tags, ["default"]);
  assert.equal(second.server.host, "localhost");
});
