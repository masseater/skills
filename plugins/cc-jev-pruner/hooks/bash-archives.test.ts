import { expect, test } from "claude-code/testing";

import {
  archiveWrites,
  hooked,
  lastDecision,
  persisted,
  resultOf,
  runPlain,
  STDOUT,
  stdoutOf,
} from "./bash.test.support.js";
import type { Run, Setup } from "./bash.test.support.js";
import {
  Array as Arr,
  Effect,
  MutableRef,
  Option,
  Record as Rec,
  String as Str,
  pipe,
} from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-bash-archives-test.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.hooks-bash-archives-test.one */
const ONE = 1;
/** @hime5 cc-jev-pruner.hooks-bash-archives-test.budget */
const BUDGET = 8000;
/** @hime5 cc-jev-pruner.hooks-bash-archives-test.nesting */
const NESTING = 20;
/** @hime5 cc-jev-pruner.hooks-bash-archives-test.stderr */
const STDERR = "stderr stays intact";
/** @hime5 cc-jev-pruner.hooks-bash-archives-test.archive */
const ARCHIVE = ".claude/fast-jev-output/bash-bash-test.txt";
/** @hime5 cc-jev-pruner.hooks-bash-archives-test.host-path */
const HOST_PATH = "/project/.claude/tool-results/large-output.txt";
/** @hime5 cc-jev-pruner.hooks-bash-archives-test.ending */
const ENDING = `compiled module 199 successfully

[fast-jev-output full output: ${ARCHIVE} (Read or grep it if needed)]`;

const fullRead = (text: string) => (): Promise<string> => Promise.resolve(text);

test("a large recovery read of an archive is not trimmed again", () =>
  runPlain(
    Effect.gen(function* recovery() {
      const first = yield* hooked({ options: { diagnostics: true } });
      const archives = new Set(Option.toArray(first.trimmed.archived));
      const again = yield* hooked({
        options: { diagnostics: true },
        archives,
        command: `sed -n "1,2000p" ${ARCHIVE}`,
      });
      const later = yield* hooked({ options: { diagnostics: true }, archives });

      expect([
        Str.includes("fast-jev-output trimmed")(stdoutOf(first)),
        again.trimmed.answer === again.original,
        again.bodies.length,
        lastDecision(again).decision,
        later.bodies.length > NONE,
      ]).toEqual([true, true, NONE, "archive_recovery", true]);
    }),
  ));

test("the archive footer counts toward the saved-output budget", () =>
  runPlain(
    Effect.gen(function* footer() {
      const path = `/project/${Str.repeat(NESTING)("nested-dir/")}output.txt`;
      const run = yield* hooked({
        options: { persistedMaxChars: BUDGET },
        result: persisted(path, "short host preview"),
        read: fullRead(STDOUT),
      });

      expect([
        run.trimmed.answer === run.original,
        Str.length(stdoutOf(run)) <= BUDGET,
        Str.includes(`full output: ${path}`)(stdoutOf(run)),
        Rec.has(resultOf(run), "persistedOutputPath"),
      ]).toEqual([false, true, true, false]);
    }),
  ));

test("saved output is left alone when persisted-output pruning is off", () =>
  runPlain(
    Effect.gen(function* off() {
      const run = yield* hooked({
        options: { persistedOutputs: false },
        result: persisted("/project/output.txt", STDOUT),
      });

      expect([run.trimmed.answer === run.original, run.reads.length, run.bodies.length]).toEqual([
        true,
        NONE,
        NONE,
      ]);
    }),
  ));

test("complete host-saved output is scored and its archive reused", () =>
  runPlain(
    Effect.gen(function* hostSaved() {
      const complete = `${STDOUT}\n${STDERR}`;
      const run = yield* hooked({
        result: {
          persistedOutputPath: HOST_PATH,
          persistedOutputSize: Str.length(complete),
          stdout: "short host preview",
          stderr: "",
        },
        read: fullRead(complete),
      });

      expect([
        run.reads,
        archiveWrites(run).length,
        run.bodies.length > NONE,
        Str.includes(STDERR)(stdoutOf(run)),
        Str.includes(`[fast-jev-output full output: ${HOST_PATH} (Read or grep it if needed)]`)(
          stdoutOf(run),
        ),
        Rec.has(resultOf(run), "persistedOutputPath"),
        Rec.has(resultOf(run), "persistedOutputSize"),
      ]).toEqual([[HOST_PATH], NONE, true, true, true, false, false]);
    }),
  ));

const hostKept = (setup: Setup, scored: boolean): Effect.Effect<readonly unknown[]> =>
  Effect.map(
    hooked({ ...setup, result: persisted("/project/tool-results/original.txt", STDOUT) }),
    (run: Run) => [
      run.trimmed.answer === run.original,
      archiveWrites(run).length,
      scored || (run.messageReads === NONE && run.bodies.length === NONE),
    ],
  );

test("the host archive stays when the output is small, unreadable or scoring fails", () =>
  runPlain(
    Effect.gen(function* hostArchive() {
      const results = yield* Effect.all(
        [
          hostKept({ read: fullRead("small output") }, false),
          hostKept({ read: () => Promise.reject(new Error("file unavailable")) }, false),
          hostKept(
            {
              read: fullRead(STDOUT),
              respond: () => Promise.reject(new Error("network unavailable")),
            },
            true,
          ),
        ],
        { concurrency: 1 },
      );
      const expected = [true, NONE, true];

      expect(results).toEqual([expected, expected, expected]);
    }),
  ));

test("complete output is saved before scoring and its reference follows the last kept line", () =>
  runPlain(
    Effect.gen(function* saved() {
      const run = yield* hooked({ options: { chunkLines: ONE } });
      const archiveAt = Arr.findFirstIndex(run.events, (event) => event === `write ${ARCHIVE}`);
      const fetchAt = Arr.findFirstIndex(run.events, (event) => event === "fetch");

      expect([
        pipe(
          run.writes,
          Arr.filter(([path]) => path === ARCHIVE),
        ),
        Option.getOrElse(archiveAt, () => -ONE) < Option.getOrElse(fetchAt, () => NONE),
        run.bodies.length > ONE,
        Str.endsWith(ENDING)(stdoutOf(run)),
        resultOf(run).stderr,
      ]).toEqual([[[ARCHIVE, `${STDOUT}\n${STDERR}`]], true, true, true, STDERR]);
    }),
  ));

test("output stays whole without scoring when the archive cannot be written", () =>
  runPlain(
    Effect.gen(function* diskFull() {
      const writes = MutableRef.make(NONE);
      const run = yield* hooked({
        write: () => {
          const count = MutableRef.incrementAndGet(writes);
          if (count === ONE) {
            return Promise.resolve();
          }
          return Promise.reject(new Error("disk full"));
        },
      });

      expect([run.trimmed.answer === run.original, run.bodies.length]).toEqual([true, NONE]);
    }),
  ));

test("credential-like output passes through without being sent or saved", () =>
  runPlain(
    Effect.gen(function* secret() {
      const run = yield* hooked({ result: { stdout: `${STDOUT}\npassword=synthetic-test-value` } });

      expect([
        archiveWrites(run).length,
        run.bodies.length,
        run.trimmed.answer === run.original,
      ]).toEqual([NONE, NONE, true]);
    }),
  ));
