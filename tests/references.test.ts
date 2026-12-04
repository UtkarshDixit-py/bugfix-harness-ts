import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { verifySuite } from "../evals/verify-references.ts";
import { SUITES } from "../evals/suites.ts";

describe("hard suite references", () => {
  it("every hard case fails before its reference fix and passes after it", async () => {
    const results = await verifySuite("hard");
    expect(results.length).toBeGreaterThanOrEqual(10);
    for (const r of results) expect(r.problems, r.name).toEqual([]);
  }, 120_000);

  it("keeps reference fixes and provenance outside the case folders", () => {
    const suite = SUITES.hard;
    for (const name of readdirSync(suite.casesDir)) {
      const caseDir = path.join(suite.casesDir, name);
      expect(existsSync(path.join(suite.referencesDir!, name)), name).toBe(true);
      expect(path.relative(caseDir, path.join(suite.referencesDir!, name)).startsWith(".."), name).toBe(true);
      expect(existsSync(path.join(caseDir, "PROVENANCE.md")), name).toBe(false);
    }
  });
});
