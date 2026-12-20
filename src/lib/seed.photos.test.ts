import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import { buildSeed } from "./seed";

it("has a real photo file for every picture on the demo entries", () => {
  const keys = buildSeed("2026-12-20").entries.flatMap((e) => [e.mediaKey, e.proofKey]).filter((k): k is string => !!k);
  expect(keys.length).toBeGreaterThan(0);
  expect(keys.filter((k) => !existsSync(`public/seed-photos/${k}`))).toEqual([]);
});
