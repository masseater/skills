import { expect, test } from "claude-code/testing";

import {
  archiveWrites,
  decisionsOf,
  hooked,
  lastDecision,
  persisted,
  resultOf,
  runPlain,
  STDOUT,
  stdoutOf,
} from "./bash.test.support.js";
import type { Run, Setup } from "./bash.test.support.js";
import { Array as Arr, Effect, Option, String as Str, pipe } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-bash-diagnostics-test.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.hooks-bash-diagnostics-test.one */
const ONE = 1;
/** @hime5 cc-jev-pruner.hooks-bash-diagnostics-test.bad-request */
const BAD_REQUEST = 400;
/** @hime5 cc-jev-pruner.hooks-bash-diagnostics-test.small-preview */
const SMALL_PREVIEW = 2048;
/** @hime5 cc-jev-pruner.hooks-bash-diagnostics-test.middle-preview */
const MIDDLE_PREVIEW = 2146;
/** @hime5 cc-jev-pruner.hooks-bash-diagnostics-test.large-preview */
const LARGE_PREVIEW = 8000;
/** @hime5 cc-jev-pruner.hooks-bash-diagnostics-test.few-requests */
const FEW_REQUESTS = 11;
/** @hime5 cc-jev-pruner.hooks-bash-diagnostics-test.more-requests */
const MORE_REQUESTS = 12;
/** @hime5 cc-jev-pruner.hooks-bash-diagnostics-test.per-request */
const PER_REQUEST = 192;
/** @hime5 cc-jev-pruner.hooks-bash-diagnostics-test.progress */
const PROGRESS = 4000;
/** @hime5 cc-jev-pruner.hooks-bash-diagnostics-test.progress-words */
const PROGRESS_WORDS = 30;
/** @hime5 cc-jev-pruner.hooks-bash-diagnostics-test.chunk-chars */
const CHUNK_CHARS = 4000;
/** @hime5 cc-jev-pruner.hooks-bash-diagnostics-test.host-repeats */
const HOST_REPEATS = 1500;
/** @hime5 cc-jev-pruner.hooks-bash-diagnostics-test.native-repeats */
const NATIVE_REPEATS = 150;
/** @hime5 cc-jev-pruner.hooks-bash-diagnostics-test.native-budget */
const NATIVE_BUDGET = 2250;
/** @hime5 cc-jev-pruner.hooks-bash-diagnostics-test.preview-repeats */
const PREVIEW_REPEATS = 60;
/** @hime5 cc-jev-pruner.hooks-bash-diagnostics-test.document-words */
const DOCUMENT_WORDS = 12_000;
/** @hime5 cc-jev-pruner.hooks-bash-diagnostics-test.private */
const PRIVATE = "synthetic private content";
/** @hime5 cc-jev-pruner.hooks-bash-diagnostics-test.native-text */
const NATIVE_TEXT = "native rendered text";
/** @hime5 cc-jev-pruner.hooks-bash-diagnostics-test.hook-preview */
const HOOK_PREVIEW = 7;

/** @hime5 cc-jev-pruner.hooks-bash-diagnostics-test.diagnostics */
const DIAGNOSTICS = { diagnostics: true };
const withOptions = (options: Readonly<Record<string, unknown>>, setup: Setup = {}): Setup => ({
  ...setup,
  options: { ...DIAGNOSTICS, ...options },
});

const fullRead = (text: string) => (): Promise<string> => Promise.resolve(text);

const limitFor = (size: number): Effect.Effect<readonly unknown[]> => {
  const result = persisted("/project/full.txt", "preview");
  const setup = withOptions({}, { result, text: Str.repeat(size)("p"), read: fullRead(STDOUT) });
  return Effect.map(hooked(setup), (run) => [run.bodies.length, lastDecision(run).requestLimit]);
};

test("scoring is bounded by the visible preview, not the archive size", () =>
  runPlain(
    Effect.gen(function* previews() {
      const results = yield* Effect.all(
        [limitFor(SMALL_PREVIEW), limitFor(MIDDLE_PREVIEW), limitFor(LARGE_PREVIEW)],
        { concurrency: 1 },
      );

      expect(
        pipe(
          results,
          Arr.map(([requests, limit]) => [
            Number(requests) > NONE && Number(requests) <= Number(limit),
            limit,
          ]),
        ),
      ).toEqual([
        [true, FEW_REQUESTS],
        [true, MORE_REQUESTS],
        [true, MORE_REQUESTS],
      ]);
    }),
  ));

const overflowing = (): Promise<{
  status: number;
  ok: boolean;
  headers: Record<string, string>;
  text: string;
}> => Promise.resolve({ status: BAD_REQUEST, ok: false, headers: {}, text: "max_tokens_exceeded" });

test("a one-call allowance is shared with token-limit retries", () =>
  runPlain(
    Effect.gen(function* shared() {
      const run = yield* hooked(
        withOptions({ maxScoringRequests: NONE }, { respond: overflowing }),
      );

      expect([
        run.trimmed.answer === run.original,
        run.bodies.length,
        lastDecision(run).requestLimit,
      ]).toEqual([true, ONE, ONE]);
    }),
  ));

test("scoring is skipped when one request cannot cover enough output to fit the preview", () =>
  runPlain(
    Effect.gen(function* oneRequest() {
      const full = `start\n${Arr.join(
        Arr.makeBy(
          PROGRESS,
          (index) => `progress ${String(index)} ${Str.repeat(PROGRESS_WORDS)("cached ")}`,
        ),
        "\n",
      )}\nserial=important-tail`;
      const result = persisted("/project/full.txt", STDOUT);
      const text = Str.repeat(PER_REQUEST)("p");
      const run = yield* hooked(withOptions({}, { result, text, read: fullRead(full) }));

      expect([
        run.trimmed.answer === run.original,
        run.bodies.length,
        lastDecision(run).requestLimit,
      ]).toEqual([true, NONE, ONE]);
    }),
  ));

const cappedAt = (persistedMaxChars: number): Effect.Effect<readonly unknown[]> => {
  const complete = `${STDOUT}\nERROR: deployment blocked`;
  const text = Str.repeat(NATIVE_REPEATS)("native preview ");
  const preview = Str.repeat(HOST_REPEATS)("host stdout preview ");
  const result = persisted("/project/complete-log.txt", preview);
  const options = { chunkChars: CHUNK_CHARS, persistedMaxChars };
  const setup = withOptions(options, { result, text, read: fullRead(complete) });
  return Effect.map(hooked(setup), (run: Run) => [
    run.trimmed.answer === run.original,
    Str.length(stdoutOf(run)) <= Str.length(text),
    Str.includes("ERROR: deployment blocked")(stdoutOf(run)),
    Str.includes("full output: /project/complete-log.txt")(stdoutOf(run)),
    resultOf(run).stderr,
    archiveWrites(run).length,
    lastDecision(run).modelVisibleBudgetChars,
  ]);
};

test("saved output is capped at the native visible size", () =>
  runPlain(
    Effect.gen(function* capped() {
      const results = yield* Effect.all([cappedAt(NONE), cappedAt(LARGE_PREVIEW)], {
        concurrency: 1,
      });
      const expected = [false, true, true, true, "", NONE, NATIVE_BUDGET];

      expect(results).toEqual([expected, expected]);
    }),
  ));

const footerUnfit = (text: string): Effect.Effect<readonly unknown[]> => {
  const result = persisted("/project/complete-log.txt", STDOUT);
  const setup = withOptions({}, { result, text, read: fullRead(STDOUT) });
  return Effect.map(hooked(setup), (run) => [
    run.trimmed.answer === run.original,
    run.bodies.length,
    lastDecision(run).decision,
  ]);
};

test("native output stays unscored when its visible budget cannot fit a footer", () =>
  runPlain(
    Effect.gen(function* footer() {
      const results = yield* Effect.all([footerUnfit(""), footerUnfit("tiny")], { concurrency: 1 });
      const expected = [true, NONE, "footer_exceeds_budget"];

      expect(results).toEqual([expected, expected]);
    }),
  ));

test("small output is recorded without history, requests or output text", () =>
  runPlain(
    Effect.gen(function* small() {
      const run = yield* hooked(
        withOptions({}, { result: { stdout: PRIVATE }, text: NATIVE_TEXT }),
      );
      const decision = Option.getOrElse(Arr.head(decisionsOf(run)), () => ({}));

      expect(decision).toMatchObject({
        decision: "below_threshold",
        requests: NONE,
        sourceChars: Str.length(PRIVATE),
        modelVisibleCharsBefore: Str.length(NATIVE_TEXT),
        hookStdoutCharsBefore: Str.length(PRIVATE),
        hookStdoutCharsAfter: Str.length(PRIVATE),
      });
      expect([
        run.trimmed.answer === run.original,
        pipe(
          run.logs,
          Arr.some((line) => Str.includes("synthetic private")(line)),
        ),
        run.messageReads,
        run.bodies.length,
      ]).toEqual([true, false, NONE, NONE]);
    }),
  ));

test("protected documents are skipped before history is read", () =>
  runPlain(
    Effect.gen(function* document() {
      const stdout = `{"data":"${Str.repeat(DOCUMENT_WORDS)("cache ")}"}`;
      const run = yield* hooked(withOptions({}, { result: { stdout } }));

      expect([
        run.trimmed.answer === run.original,
        lastDecision(run).decision,
        run.messageReads,
        run.bodies.length,
      ]).toEqual([true, "document", NONE, NONE]);
    }),
  ));

test("the archived source, hook preview and native visible text are told apart", () =>
  runPlain(
    Effect.gen(function* sizes() {
      const text = Str.repeat(PREVIEW_REPEATS)("native preview with file reference");
      const run = yield* hooked(
        withOptions(
          { chunkChars: CHUNK_CHARS },
          { result: persisted("/project/output.txt", "preview"), text, read: fullRead(STDOUT) },
        ),
      );
      const decision = lastDecision(run);

      expect(decision).toMatchObject({
        decision: "pruned",
        persisted: true,
        sourceChars: Str.length(STDOUT),
        hookStdoutCharsBefore: HOOK_PREVIEW,
        hookStdoutCharsAfter: Str.length(stdoutOf(run)),
        modelVisibleCharsBefore: Str.length(text),
        modelVisibleBudgetChars: Str.length(text),
        requests: run.bodies.length,
      });
      expect([
        Str.length(STDOUT) > Str.length(stdoutOf(run)),
        Str.length(stdoutOf(run)) <= Str.length(text),
      ]).toEqual([true, true]);
    }),
  ));

test("a scoring failure keeps the original and names the stage", () =>
  runPlain(
    Effect.gen(function* failed() {
      const run = yield* hooked(
        withOptions({}, { respond: () => Promise.reject(new Error("unavailable")) }),
      );

      expect([
        run.trimmed.answer === run.original,
        lastDecision(run).decision,
        lastDecision(run).stage,
      ]).toEqual([true, "hook_error", "scoring"]);
    }),
  ));

test("a failing diagnostic logger is ignored", () =>
  runPlain(
    Effect.gen(function* logger() {
      const run = yield* hooked(
        withOptions(
          {},
          {
            result: { stdout: "short" },
            log: () => {
              throw new Error("logger unavailable");
            },
          },
        ),
      );

      expect(run.trimmed.answer === run.original).toBe(true);
    }),
  ));
