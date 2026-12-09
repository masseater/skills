import { expect, test } from "claude-code/testing";

import { jsonParsed } from "./backend.ts";
import { choose } from "./choose.ts";
import {
  contains,
  counted,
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
} from "./output.test.support.ts";
import { estimateTokens } from "./tokens.ts";
import { Array as Arr, Effect, Option, String as Str, pipe } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-output-safety-test.min-tokens */
const MIN_TOKENS = 10_000;
/** @hime5 cc-jev-pruner.hooks-output-safety-test.log-lines */
const LOG_LINES = 30;
/** @hime5 cc-jev-pruner.hooks-output-safety-test.log-words */
const LOG_WORDS = 360;
/** @hime5 cc-jev-pruner.hooks-output-safety-test.chunk-chars */
const CHUNK_CHARS = 4000;
/** @hime5 cc-jev-pruner.hooks-output-safety-test.char-chunks */
const CHAR_CHUNKS = 15;
/** @hime5 cc-jev-pruner.hooks-output-safety-test.error-line */
const ERROR_LINE = 14;
/** @hime5 cc-jev-pruner.hooks-output-safety-test.wide-lines */
const WIDE_LINES = 1000;
/** @hime5 cc-jev-pruner.hooks-output-safety-test.wide-chars */
const WIDE_CHARS = 1700;
/** @hime5 cc-jev-pruner.hooks-output-safety-test.tiny-chunk-chars */
const TINY_CHUNK_CHARS = 10;
/** @hime5 cc-jev-pruner.hooks-output-safety-test.wide-state-tokens */
const WIDE_STATE_TOKENS = 30_000;
/** @hime5 cc-jev-pruner.hooks-output-safety-test.max-chunks */
const MAX_CHUNKS = 200;
/** @hime5 cc-jev-pruner.hooks-output-safety-test.short-chars */
const SHORT_CHARS = 30_000;
/** @hime5 cc-jev-pruner.hooks-output-safety-test.json-items */
const JSON_ITEMS = 400;
/** @hime5 cc-jev-pruner.hooks-output-safety-test.binary-chars */
const BINARY_CHARS = 9000;
/** @hime5 cc-jev-pruner.hooks-output-safety-test.byte */
const BYTE = 256;
/** @hime5 cc-jev-pruner.hooks-output-safety-test.build-lines */
const BUILD_LINES = 400;
/** @hime5 cc-jev-pruner.hooks-output-safety-test.build-error-at */
const BUILD_ERROR_AT = 200;
/** @hime5 cc-jev-pruner.hooks-output-safety-test.build-words */
const BUILD_WORDS = 30;
/** @hime5 cc-jev-pruner.hooks-output-safety-test.detail-lines */
const DETAIL_LINES = 6000;
/** @hime5 cc-jev-pruner.hooks-output-safety-test.detail-words */
const DETAIL_WORDS = 20;
/** @hime5 cc-jev-pruner.hooks-output-safety-test.small-state-tokens */
const SMALL_STATE_TOKENS = 1000;
/** @hime5 cc-jev-pruner.hooks-output-safety-test.huge-line */
const HUGE_LINE = 60_006;
/** @hime5 cc-jev-pruner.hooks-output-safety-test.few-lines */
const FEW_LINES = 5;
/** @hime5 cc-jev-pruner.hooks-output-safety-test.few-chunks */
const FEW_CHUNKS = 2;

/** @hime5 cc-jev-pruner.hooks-output-safety-test.log */
const LOG = joined(
  linesOf(LOG_LINES, (index) => `INFO ${String(index)} ${repeated("log ", LOG_WORDS)}`),
);
/** @hime5 cc-jev-pruner.hooks-output-safety-test.log-lines-of */
const LOG_LINES_OF = splitLines(LOG);

test("a large log of two line-based chunks is pruned by character-based chunks", () =>
  runTest(
    Effect.gen(function* byCharacters() {
      const jev = yield* counted(scoringAll(NONE));
      const input = { command: "make", goal: "check build status", output: LOG };
      const byLines = yield* trim(input, jev.ask);
      const byChars = yield* trim(input, jev.ask, { chunkChars: CHUNK_CHARS });

      expect([estimateTokens(LOG) > MIN_TOKENS, byLines.trimmed, byChars.trimmed]).toEqual([
        true,
        false,
        true,
      ]);
      expect([
        byChars.chunks,
        contains(byChars.output, lineAt(LOG_LINES_OF, NONE)),
        contains(byChars.output, lineAt(LOG_LINES_OF, LOG_LINES - ONE)),
        byChars.charsAfter < byChars.charsBefore,
      ]).toEqual([CHAR_CHUNKS, true, true, true]);
    }),
  ));

test("documents and errors survive character-based chunks", () =>
  runTest(
    Effect.gen(function* documentsAndErrors() {
      const jev = yield* counted(scoringAll(NONE));
      const document = yield* trim(
        { command: "cat build.log", goal: "read", output: LOG },
        jev.ask,
        {
          chunkChars: CHUNK_CHARS,
        },
      );
      const calls = yield* jev.calls;
      const failing = pipe(
        LOG_LINES_OF,
        Arr.replace(ERROR_LINE, "ERROR missing required object engine.o"),
        Option.getOrElse(() => LOG_LINES_OF),
      );
      const result = yield* trim(
        { command: "make", goal: "fix build", output: joined(failing) },
        jev.ask,
        {
          chunkChars: CHUNK_CHARS,
        },
      );

      expect([document.output === LOG, calls]).toEqual([true, NONE]);
      expect([result.trimmed, contains(result.output, "engine.o")]).toEqual([true, true]);
    }),
  ));

test("decisions are capped and every character stays when all chunks are kept", () =>
  runTest(
    Effect.gen(function* allKept() {
      const large = joined(
        linesOf(WIDE_LINES, (index) => `${String(index)}: ${repeated("x", WIDE_CHARS)}`),
      );
      const result = yield* trim(
        { command: "make", goal: "inspect", output: large },
        scoringAll(ONE),
        {
          chunkChars: TINY_CHUNK_CHARS,
          maxStateTokens: WIDE_STATE_TOKENS,
        },
      );

      expect([result.chunks <= MAX_CHUNKS, result.output === large]).toEqual([true, true]);
    }),
  ));

test("the token floor cannot be lowered", () =>
  runTest(
    Effect.gen(function* tokenFloor() {
      const jev = yield* counted(scoringAll(NONE));
      const short = Str.slice(NONE, SHORT_CHARS)(LOG);
      const result = yield* trim({ command: "make", goal: "check", output: short }, jev.ask, {
        chunkChars: ONE,
        minTokens: NONE,
      });
      const calls = yield* jev.calls;

      expect([result.output === short, calls]).toEqual([true, NONE]);
    }),
  ));

test("a JSON document is left alone", () =>
  runTest(
    Effect.gen(function* jsonDocument() {
      const items = linesOf(JSON_ITEMS, (index) => `  {"item": "${String(index)}"},`);
      const json = joined(["[", ...items, '  {"item": "end"}', "]"]);
      const result = yield* trim(
        { command: "cat items.json", goal: "g", output: json },
        scoringAll(NONE),
      );

      expect([result.trimmed, result.output === json, Option.isSome(jsonParsed(json))]).toEqual([
        false,
        true,
        true,
      ]);
    }),
  ));

test("binary output is left alone", () =>
  runTest(
    Effect.gen(function* binaryOutput() {
      const binary = Arr.join(
        linesOf(BINARY_CHARS, (index) => String.fromCodePoint(index % BYTE)),
        "",
      );
      const result = yield* trim({ command: "run", goal: "g", output: binary }, scoringAll(NONE));

      expect(result.trimmed).toBe(false);
    }),
  ));

test("a chunk that looks like an error stays even when Jev drops it", () =>
  runTest(
    Effect.gen(function* errorChunk() {
      const output = joined(
        linesOf(BUILD_LINES, (index) =>
          choose(
            index === BUILD_ERROR_AT,
            "ERROR: boom",
            `[${String(index)}] compiled module ${String(index)} fine ${repeated("cache ", BUILD_WORDS)}`,
          ),
        ),
      );
      const result = yield* trim({ command: "npm run build", goal: "g", output }, scoringAll(NONE));

      expect([result.trimmed, contains(result.output, "ERROR: boom")]).toEqual([true, true]);
    }),
  ));

test("chunks that were never scored are kept instead of dropped", () =>
  runTest(
    Effect.gen(function* unscored() {
      const output = joined(
        linesOf(DETAIL_LINES, (index) => `[${String(index)}] ${repeated("detail ", DETAIL_WORDS)}`),
      );
      const result = yield* trim(
        { command: "npm run build", goal: "g", output },
        scoringAll(NONE),
        {
          maxStateTokens: SMALL_STATE_TOKENS,
        },
      );

      expect(contains(result.output, "[3000]")).toBe(true);
    }),
  ));

test("one enormous line is split so it can still be trimmed", () =>
  runTest(
    Effect.gen(function* hugeLine() {
      const result = yield* trim(
        { command: "run", goal: "g", output: repeated("x", HUGE_LINE) },
        scoringAll(NONE),
        {
          chunkLines: FEW_LINES,
        },
      );

      expect(result.chunks > FEW_CHUNKS).toBe(true);
    }),
  ));
