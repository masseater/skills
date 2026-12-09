import { expect, test } from "claude-code/testing";

import { classifyInformation } from "./bash-retention.ts";
import { Array as Arr, pipe } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-bash-retention-test.cases */
const CASES = [
  ["reference", "# Dataset usage\nSelect the metadata configuration."],
  ["reference", "Warning: unauthenticated download\n---\nconfigs:\n- config_name: metadata"],
  ["reference", "Usage\n=====\nRead the input before changing it."],
  ["reference", "Help on class LinearGaussianBayesianNetwork:"],
  ["reference", "  401c23:\tucomiss xmm6,xmm2"],
  ["reference", "  401c23:\t0f 2e f2\tucomiss xmm6,xmm2"],
  ["reference", "817\t  401c23:\tucomiss xmm6,xmm2"],
  ["reference", 'src/index.ts:42:export const configuration = { mode: "strict" };'],
  ["reference", "def simulate(samples):\n    return samples"],
  ["diagnostic", "WARNING: deprecated option"],
  ["diagnostic", "ValueError: bad input"],
  ["result", "Tests: 17 passed, 0 failed"],
  ["result", "Artifact: dist/app.js"],
  ["progress", "INFO cache hit\nDownloading package 1/200"],
  ["unknown", "serial=SN-unique-release"],
  ["unknown", "node_modules/serialize-error/error.js"],
] as const;

test("content is classified by what it holds", () => {
  const found = pipe(
    CASES,
    Arr.map(([, content]) => classifyInformation(content)),
  );
  const expected = pipe(
    CASES,
    Arr.map(([category]) => category),
  );

  expect(found).toEqual(expected);
});
