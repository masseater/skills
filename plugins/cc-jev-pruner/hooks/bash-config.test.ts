import { expect, test } from "claude-code/testing";

import { jsonParsed } from "./backend.js";
import { resolveBashConfig } from "./bash-config.js";
import { looksSecret } from "./bash-secrets.js";
import { hooked, runPlain } from "./bash.test.support.js";
import { Array as Arr, Effect, Option, pipe } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-bash-config-test.min-tokens */
const MIN_TOKENS = 10_000;
/** @hime5 cc-jev-pruner.hooks-bash-config-test.raised-tokens */
const RAISED_TOKENS = 15_000;
/** @hime5 cc-jev-pruner.hooks-bash-config-test.chunk-lines */
const CHUNK_LINES = 20;
/** @hime5 cc-jev-pruner.hooks-bash-config-test.few-lines */
const FEW_LINES = 5;
/** @hime5 cc-jev-pruner.hooks-bash-config-test.threshold */
const THRESHOLD = 0.5;
/** @hime5 cc-jev-pruner.hooks-bash-config-test.high-threshold */
const HIGH_THRESHOLD = 0.8;
/** @hime5 cc-jev-pruner.hooks-bash-config-test.state-tokens */
const STATE_TOKENS = 25_000;
/** @hime5 cc-jev-pruner.hooks-bash-config-test.small-state-tokens */
const SMALL_STATE_TOKENS = 5000;
/** @hime5 cc-jev-pruner.hooks-bash-config-test.persisted-chars */
const PERSISTED_CHARS = 8000;

test("the configuration has documented defaults", () => {
  const config = resolveBashConfig({});

  expect([
    config.minTokens,
    config.chunkLines,
    config.keepThreshold,
    config.maxStateTokens,
  ]).toEqual([MIN_TOKENS, CHUNK_LINES, THRESHOLD, STATE_TOKENS]);
});

test("pruning of engine-saved output can be turned off", () => {
  expect(resolveBashConfig({ persistedOutputs: false }).persistedOutputs).toBe(false);
});

test("options override the defaults", () => {
  const config = resolveBashConfig({
    minTokens: RAISED_TOKENS,
    chunkLines: FEW_LINES,
    keepThreshold: HIGH_THRESHOLD,
    maxStateTokens: SMALL_STATE_TOKENS,
  });

  expect([
    config.minTokens,
    config.persistedOutputs,
    config.persistedMaxChars,
    config.chunkLines,
    config.keepThreshold,
    config.maxStateTokens,
  ]).toEqual([RAISED_TOKENS, true, PERSISTED_CHARS, FEW_LINES, HIGH_THRESHOLD, SMALL_STATE_TOKENS]);
});

test("the token floor cannot be lowered by current or legacy options", () => {
  expect(resolveBashConfig({ minTokens: 1, minChars: 0 }).minTokens).toBe(MIN_TOKENS);
});

test("credential-like commands and output are detected", () => {
  expect([
    looksSecret("cat .env", ""),
    looksSecret("printf value", "api_key=secret-value"),
    looksSecret("ls", "src README.md"),
  ]).toEqual([true, true, false]);
});

test("the Jev body goes to OpenRouter without allowing training", () =>
  runPlain(
    Effect.gen(function* posted() {
      const run = yield* hooked();
      const first = pipe(
        Arr.head(run.bodies),
        Option.flatMap((body) => jsonParsed(body)),
        Option.getOrElse((): unknown => ({})),
      );

      expect(first).toMatchObject({
        provider: { data_collection: "deny" },
        model: "typesafe/jev-1.13",
        questions: {},
      });
    }),
  ));
