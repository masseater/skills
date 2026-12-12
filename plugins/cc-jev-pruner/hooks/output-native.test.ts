import { expect, test } from "claude-code/testing";

import { choose } from "./choose.js";
import type { Engine } from "./engine.js";
import { JevFailed } from "./jev.js";
import type { Ask } from "./jev.js";
import type { TrimFailure } from "./output-trim.js";
import {
  answersFor,
  chunkTextsOf,
  contains,
  isRefinement,
  joined,
  NONE,
  ONE,
  runTest,
  scoringAll,
  trim,
} from "./output.test.support.js";
import {
  allKept,
  around,
  DROP,
  IMPORTANT,
  KEEP,
  LAST,
  progressWith,
} from "./progress.test.support.js";
import { estimateTokens } from "./tokens.js";
import { Array as Arr, Effect, Record as Rec, Ref, String as Str, pipe } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-output-native-test.min-tokens */
const MIN_TOKENS = 10_000;
/** @hime5 cc-jev-pruner.hooks-output-native-test.error-at */
const ERROR_AT = 850;
/** @hime5 cc-jev-pruner.hooks-output-native-test.budget */
const BUDGET = 1900;
/** @hime5 cc-jev-pruner.hooks-output-native-test.unsure */
const UNSURE = 0.11;

/** @hime5 cc-jev-pruner.hooks-output-native-test.native */
const NATIVE = progressWith(
  new Map([
    [ERROR_AT, "ERROR: deployment blocked because the release directory is not writable."],
    [LAST, "Build failed. Exit status: 1"],
  ]),
);
/** @hime5 cc-jev-pruner.hooks-output-native-test.native-input */
const NATIVE_INPUT = {
  command: "build",
  goal: "Report the deployment blocker and exit status.",
  output: joined(NATIVE),
  fullOutputPath: "/logs/full-output.txt",
};

const isolatingAsk =
  (refined: Ref.Ref<readonly string[]>): Ask =>
  (state, questions) => {
    const texts = chunkTextsOf(state);
    const groups = pipe(
      Rec.keys(questions),
      Arr.filter((id) => Str.startsWith("g")(id)),
      Arr.map((id) => texts.get(id) ?? ""),
    );
    const score = (id: string): number => choose(IMPORTANT.test(texts.get(id) ?? ""), KEEP, DROP);
    return refined.pipe(
      Ref.update((seen) => [...seen, ...groups]),
      Effect.as(answersFor(questions, score)),
    );
  };

test("required lines are isolated from noise before a tight budget is fit", () =>
  runTest(
    Effect.gen(function* isolated() {
      const refined = yield* Ref.make<readonly string[]>([]);
      const result = yield* trim(NATIVE_INPUT, isolatingAsk(refined), { maxChars: BUDGET });
      const texts = yield* Ref.get(refined);

      expect([
        estimateTokens(NATIVE_INPUT.output) > MIN_TOKENS,
        texts.length > NONE,
        pipe(
          texts,
          Arr.every((text) => !contains(text, "\n")),
        ),
        result.trimmed,
        result.charsAfter <= BUDGET,
        allKept(result.output, NATIVE, [NONE, ...around(ERROR_AT), LAST - ONE, LAST]),
        contains(result.output, "full output: /logs/full-output.txt"),
      ]).toEqual([true, true, true, true, true, true, true]);
    }),
  ));

/** @hime5 cc-jev-pruner.hooks-output-native-test.mode */
type Mode = "uncertain" | "missing" | "failed";

const refiningAs =
  (mode: Mode): Ask =>
  (state, questions) => {
    if (!isRefinement(questions)) {
      return scoringAll(KEEP)(state, questions);
    }
    if (mode === "failed") {
      return Effect.fail(JevFailed.make({ reason: "unavailable" }));
    }
    return Effect.succeed(
      choose(
        mode === "missing",
        {},
        answersFor(questions, () => UNSURE),
      ),
    );
  };

const untouchedWhen = (mode: Mode): Effect.Effect<boolean, TrimFailure, Engine> =>
  Effect.map(
    trim(NATIVE_INPUT, refiningAs(mode), { maxChars: BUDGET }),
    (result) => result.output === NATIVE_INPUT.output && !result.trimmed,
  );

test("the original stays when line refinement is uncertain, missing or fails", () =>
  runTest(
    Effect.gen(function* refinement() {
      const results = yield* Effect.all(
        [untouchedWhen("uncertain"), untouchedWhen("missing"), untouchedWhen("failed")],
        { concurrency: 1 },
      );

      expect(results).toEqual([true, true, true]);
    }),
  ));
