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

const MIN_TOKENS = 10_000;
const LOG_LINES = 30;
const LOG_WORDS = 360;
const CHUNK_CHARS = 4000;
const CHAR_CHUNKS = 15;
const ERROR_LINE = 14;
const WIDE_LINES = 1000;
const WIDE_CHARS = 1700;
const TINY_CHUNK_CHARS = 10;
const WIDE_STATE_TOKENS = 30_000;
const MAX_CHUNKS = 200;
const SHORT_CHARS = 30_000;
const JSON_ITEMS = 400;
const BINARY_CHARS = 9000;
const BYTE = 256;
const BUILD_LINES = 400;
const BUILD_ERROR_AT = 200;
const BUILD_WORDS = 30;
const DETAIL_LINES = 6000;
const DETAIL_WORDS = 20;
const SMALL_STATE_TOKENS = 1000;
const HUGE_LINE = 60_006;
const FEW_LINES = 5;
const FEW_CHUNKS = 2;

const LOG = joined(
  linesOf(LOG_LINES, (index) => `INFO ${String(index)} ${repeated("log ", LOG_WORDS)}`),
);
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
