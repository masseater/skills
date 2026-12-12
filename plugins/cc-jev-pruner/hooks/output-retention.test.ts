import { expect, test } from "claude-code/testing";

import { jsonText } from "./backend.js";
import type { ConversationMessage } from "./bash-history.js";
import { choose } from "./choose.js";
import type { Engine } from "./engine.js";
import type { Ask } from "./jev.js";
import type { TrimFailure } from "./output-trim.js";
import {
  answersFor,
  contains,
  counted,
  failingWith,
  joined,
  lineAt,
  linesOf,
  NONE,
  ONE,
  repeated,
  runTest,
  scoringAll,
  splitLines,
  trim,
} from "./output.test.support.js";
import { estimateTokens } from "./tokens.js";
import {
  Array as Arr,
  Effect,
  Option,
  Record as Rec,
  Schema,
  String as Str,
  pipe,
} from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-output-retention-test.min-tokens */
const MIN_TOKENS = 10_000;
/** @hime5 cc-jev-pruner.hooks-output-retention-test.noise-lines */
const NOISE_LINES = 400;
/** @hime5 cc-jev-pruner.hooks-output-retention-test.noise-words */
const NOISE_WORDS = 30;
/** @hime5 cc-jev-pruner.hooks-output-retention-test.budget */
const BUDGET = 1000;
/** @hime5 cc-jev-pruner.hooks-output-retention-test.wide-budget */
const WIDE_BUDGET = 20_000;
/** @hime5 cc-jev-pruner.hooks-output-retention-test.first-kept */
const FIRST_KEPT = 100;
/** @hime5 cc-jev-pruner.hooks-output-retention-test.kept-gap */
const KEPT_GAP = 60;
/** @hime5 cc-jev-pruner.hooks-output-retention-test.release-at */
const RELEASE_AT = 207;
/** @hime5 cc-jev-pruner.hooks-output-retention-test.sure */
const SURE = 0.99;
/** @hime5 cc-jev-pruner.hooks-output-retention-test.barely-unsure */
const BARELY_UNSURE = 0.11;
/** @hime5 cc-jev-pruner.hooks-output-retention-test.undecided */
const UNDECIDED = 0.49;
/** @hime5 cc-jev-pruner.hooks-output-retention-test.unsure-scores */
const UNSURE_SCORES = [BARELY_UNSURE, UNDECIDED, SURE] as const;
/** @hime5 cc-jev-pruner.hooks-output-retention-test.earlier */
const EARLIER = 10;
/** @hime5 cc-jev-pruner.hooks-output-retention-test.earlier-words */
const EARLIER_WORDS = 150;
/** @hime5 cc-jev-pruner.hooks-output-retention-test.state-tokens */
const STATE_TOKENS = 5000;
/** @hime5 cc-jev-pruner.hooks-output-retention-test.many-requests */
const MANY_REQUESTS = 200;

/** @hime5 cc-jev-pruner.hooks-output-retention-test.noise */
const NOISE = joined(
  linesOf(
    NOISE_LINES,
    (index) => `INFO cache module ${String(index)} ${repeated("unchanged ", NOISE_WORDS)}`,
  ),
);

/** @hime5 cc-jev-pruner.hooks-output-retention-test.references */
const REFERENCES = [
  [
    'node -e "console.log(readme)"',
    "Warning: unauthenticated download\n---\nconfigs:\n- config_name: metadata\n# Dataset usage",
  ],
  ["sed -n '577,951p' mystery.asm", "  401c23:\tucomiss xmm6,xmm2\n  401c26:\tjbe 401c54"],
  ["custom-reader", 'export const mode = "strict";'],
  ["npm run build", "Help on class LinearGaussianBayesianNetwork:"],
] as const;

const referenceKept = (
  command: string,
  reference: string,
): Effect.Effect<readonly unknown[], TrimFailure, Engine> =>
  Effect.gen(function* kept() {
    const output = `${NOISE}\n${reference}\n${NOISE}`;
    const jev = yield* counted(scoringAll(NONE));
    const result = yield* trim({ command, output, goal: "inspect" }, jev.ask, { maxChars: BUDGET });
    const calls = yield* jev.calls;
    return [
      estimateTokens(output) > MIN_TOKENS,
      result.output === output,
      result.trimmed,
      result.decision,
      calls,
    ];
  });

test("reference content above the token floor stays whole", () =>
  runTest(
    Effect.gen(function* references() {
      const results = yield* Effect.all(
        pipe(
          REFERENCES,
          Arr.map(([command, reference]) => referenceKept(command, reference)),
        ),
        { concurrency: 1 },
      );

      expect(results).toEqual(
        pipe(
          REFERENCES,
          Arr.map(() => [true, true, false, "document", NONE]),
        ),
      );
    }),
  ));

/** @hime5 cc-jev-pruner.hooks-output-retention-test.retained */
const RETAINED = [
  "WARNING: deprecated runtime option",
  "Tests: 17 passed, 0 failed",
  "Artifact: dist/app.js",
] as const;

const withRetained = (lines: readonly string[]): readonly string[] =>
  pipe(
    lines,
    Arr.map((line, index) => {
      const offset = index - FIRST_KEPT;
      const slot = Math.floor(offset / KEPT_GAP);
      const placed = offset >= NONE && offset % KEPT_GAP === NONE;
      return Arr.get(RETAINED, slot).pipe(
        Option.filter(() => placed),
        Option.getOrElse(() => line),
      );
    }),
  );

test("confirmed noise goes while diagnostics, results and their context stay", () =>
  runTest(
    Effect.gen(function* noise() {
      const lines = withRetained(splitLines(NOISE));
      const output = joined(lines);
      const jev = yield* counted(scoringAll(NONE));
      const result = yield* trim(
        { command: "npm test", output, goal: "Check test status and artifact." },
        jev.ask,
        { maxChars: WIDE_BUDGET },
      );
      const calls = yield* jev.calls;

      expect([
        estimateTokens(output) > MIN_TOKENS,
        calls > NONE,
        result.trimmed,
        Str.length(result.output) <= WIDE_BUDGET,
        pipe(
          RETAINED,
          Arr.every((line) => contains(result.output, line)),
        ),
        contains(result.output, lineAt(lines, FIRST_KEPT - ONE)),
        contains(result.output, lineAt(lines, FIRST_KEPT + ONE)),
      ]).toEqual([true, true, true, true, true, true, true]);
    }),
  ));

test("uncertain or needed content stays despite budget pressure", () =>
  runTest(
    Effect.gen(function* uncertain() {
      const output = `${NOISE}\nrelease identifier = stable-deployment`;
      const results = yield* Effect.all(
        pipe(
          UNSURE_SCORES,
          Arr.map((score) =>
            trim(
              { command: "inventory", output, goal: "Keep the release identifier." },
              scoringAll(score),
              {
                maxChars: BUDGET,
              },
            ),
          ),
        ),
        { concurrency: 1 },
      );

      expect(
        pipe(
          results,
          Arr.map((result) => [result.output === output, result.trimmed, result.decision]),
        ),
      ).toEqual(
        pipe(
          UNSURE_SCORES,
          Arr.map(() => [true, false, "budget_unfit"]),
        ),
      );
    }),
  ));

const isRefinement = (questions: object): boolean =>
  pipe(
    Rec.keys({ ...questions }),
    Arr.some((id) => Str.startsWith("g")(id)),
  );

test("task facts stay when refinement fails", () =>
  runTest(
    Effect.gen(function* refinementFails() {
      const lines = pipe(
        splitLines(NOISE),
        Arr.replace(RELEASE_AT, "release identifier = stable-deployment"),
        Option.getOrElse((): readonly string[] => []),
      );
      const output = joined(lines);
      const refinements = yield* counted(failingWith("scorer unavailable"));
      const ask: Ask = (state, questions) =>
        choose(isRefinement(questions), refinements.ask, scoringAll(SURE))(state, questions);
      const result = yield* trim(
        { command: "inventory", output, goal: "Keep the release identifier." },
        ask,
        { maxChars: BUDGET },
      );
      const calls = yield* refinements.calls;

      expect([calls > NONE, result.output === output]).toEqual([true, true]);
    }),
  ));

/** @hime5 cc-jev-pruner.hooks-output-retention-test.scored */
const Scored = Schema.Struct({
  history: Schema.Unknown,
  chunks: Schema.Array(Schema.Struct({ id: Schema.String, text: Schema.String })),
});
const decodeScored = Schema.decodeUnknownOption(Scored);

const newestAsk: Ask = (state, questions) => {
  const found = decodeScored(state);
  const required = pipe(
    found,
    Option.exists((scored) => contains(jsonText(scored.history), "Retain release_identifier")),
  );
  const texts = new Map(
    pipe(
      found,
      Option.map((scored) => scored.chunks),
      Option.getOrElse(() => []),
      Arr.map((chunk) => [chunk.id, chunk.text] as const),
    ),
  );
  const score = (id: string): number =>
    choose(required && contains(texts.get(id) ?? "", "release_identifier"), SURE, NONE);
  return Effect.succeed(answersFor(questions, score));
};

const EARLIER_MESSAGES: readonly ConversationMessage[] = [
  ...Arr.makeBy(EARLIER, () => ({
    role: "assistant" as const,
    text: repeated("earlier context ", EARLIER_WORDS),
    toolUses: [],
  })),
  { role: "user", text: "Retain release_identifier", toolUses: [] },
];

test("chunks are scored against the newest instructions in history", () =>
  runTest(
    Effect.gen(function* newest() {
      const output = Str.replace("module 205 ", "module 205 release_identifier=stable ")(NOISE);
      const jev = yield* counted(newestAsk);
      const result = yield* trim(
        { command: "inventory", output, goal: "", messages: EARLIER_MESSAGES },
        jev.ask,
        { maxStateTokens: STATE_TOKENS, maxScoringRequests: MANY_REQUESTS },
      );
      const calls = yield* jev.calls;

      expect([
        calls > NONE,
        result.trimmed,
        contains(result.output, "release_identifier=stable"),
      ]).toEqual([true, true, true]);
    }),
  ));
