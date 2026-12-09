import { expect, layer } from "@effect/vitest";
import { Array as Arr, Effect, pipe } from "effect";

import { JS, JSX, Parsing, TS, TSX, inspected, summarize } from "#jevgrep/source.test.support.ts";
import { bytesOf, decoded } from "#jevgrep/text.ts";

/** @hime5 cc-jev-pruner.jevgrep-source-test.ts-units */
const TS_UNITS = [
  "source 2-2",
  "Settings 7-9",
  "Mode 11-11",
  "Color 13-16",
  "first, second 18-19",
  "load 22-24",
  "Outer 26-28",
  "Store.context 30-32 [30-32]",
  "Store.values 33-33 [30-32]",
  "Store.source 35-37 [30-32]",
  "Store.size 39-41 [30-32]",
  "Store.[Symbol.iterator] 43-45 [30-32]",
  "Store.read 48-50 [30-32]",
  "Store.source 51-51 [30-32]",
  "Empty 54-54",
  "source.context 56-56 [56-56]",
  "source.run 57-57 [56-56]",
  "source 60-60",
];

/** @hime5 cc-jev-pruner.jevgrep-source-test.js-units */
const JS_UNITS = [
  "source 3-3",
  "items 10-10",
  "add 16-19",
  "Queue.context 21-21 [21-21]",
  "Queue.#pending 22-22 [21-21]",
  "Queue.push 25-27 [21-21]",
  "Queue.create 29-31 [21-21]",
  "source 34-34",
];

/** @hime5 cc-jev-pruner.jevgrep-source-test.js-paths */
const JS_PATHS = ["src/queue.js", "src/queue.mjs", "src/queue.cjs"];

/** @hime5 cc-jev-pruner.jevgrep-source-test.broken */
const BROKEN = [
  ["src/string.js", 'const text = "open;\n'],
  ["src/import.ts", 'import { a,\\ b } from "./a.ts";\n'],
  ["src/types.d.ts", "interface A extends B<C {}\n"],
  ["src/view.tsx", "const view = (\n  <A>\n    <B>\n  </A>\n);\n"],
  ["src/lib.ts", '/// <reference lib=</"dom" />\nconst a = 1;\n'],
] as const;

/** @hime5 cc-jev-pruner.jevgrep-source-test.loose */
const LOOSE = [
  "let x: number = 1;\nenum E {}\nconst y = x!;\n",
  "@dec const a = 1;\n",
  '/** @typedef {import("./a").`B} B */\nconst c = 1;\n',
];

const modesOf = (
  cases: readonly (readonly [string, string])[],
): Effect.Effect<readonly string[], never, Effect.Services<ReturnType<typeof summarize>>> =>
  Effect.forEach(
    cases,
    ([path, source]) =>
      summarize(path, source).pipe(Effect.map((summary) => `${summary.mode}:${summary.fallback}`)),
    { concurrency: 1 },
  );

layer(Parsing)("inspect for TypeScript", (it) => {
  it.effect("splits TypeScript into declarations, class members and comments", () =>
    Effect.gen(function* splits() {
      const summary = yield* summarize("src/store.ts", TS);

      expect(summary).toStrictEqual({
        mode: "typescript",
        fallback: "none",
        units: TS_UNITS,
        comments: ["1-1", "4-6", "8-8", "21-21", "32-32", "47-47", "49-49"],
      });
    }),
  );

  it.effect("parses .tsx and .jsx with JSX", () =>
    Effect.gen(function* jsx() {
      const tsx = yield* summarize("src/counter.tsx", TSX);
      const plain = yield* summarize("src/app.jsx", JSX);

      expect([tsx.units, tsx.comments, plain.units, plain.comments]).toStrictEqual([
        ["source 1-1", "Counter 4-12", "View.context 14-14 [14-14]", "View.render 15-17 [14-14]"],
        ["3-3"],
        ["App 1-5", "List 8-10"],
        ["7-7"],
      ]);
    }),
  );

  it.effect("parses JavaScript without turning JSDoc into declarations", () =>
    Effect.gen(function* javascript() {
      const summaries = yield* Effect.forEach(JS_PATHS, (path) => summarize(path, JS), {
        concurrency: 1,
      });

      expect(
        pipe(
          summaries,
          Arr.map((summary) => [summary.mode, summary.units, summary.comments]),
        ),
      ).toStrictEqual(
        Arr.makeBy(JS_PATHS.length, () => [
          "typescript",
          JS_UNITS,
          ["2-2", "5-7", "9-9", "12-15", "24-24"],
        ]),
      );
    }),
  );
});

layer(Parsing)("inspect variants", (it) => {
  it.effect("parses .mts and .cts as TypeScript and picks the variant from the extension", () =>
    Effect.gen(function* variants() {
      const modes = yield* modesOf([
        ["src/a.mts", "export const answer: number = 42;\n"],
        ["src/a.cts", "export const answer: number = 42;\n"],
        ["src/identity.ts", "export const identity = <T>(value: T) => value;\n"],
        ["src/identity.tsx", "export const identity = <T>(value: T) => value;\n"],
      ]);

      expect(modes).toStrictEqual([
        "typescript:none",
        "typescript:none",
        "typescript:none",
        "text:syntax",
      ]);
    }),
  );
});

layer(Parsing)("inspect fallbacks", (it) => {
  it.effect("falls back to text on syntax errors but keeps the comments", () =>
    Effect.gen(function* broken() {
      const source = "// Broken.\nexport function broken( {\n  return 1;\n}\n/* after */\n";
      const summary = yield* summarize("src/broken.ts", source);

      expect(summary).toStrictEqual({
        mode: "text",
        fallback: "syntax",
        units: ["source 1-6"],
        comments: ["1-1", "5-5"],
      });
    }),
  );

  it.effect("falls back on broken sources and parses loose JavaScript", () =>
    Effect.gen(function* loose() {
      const broken = yield* modesOf(BROKEN);
      const parsed = yield* modesOf(
        pipe(
          LOOSE,
          Arr.map((source) => ["src/loose.js", source] as const),
        ),
      );

      expect([broken, parsed]).toStrictEqual([
        Arr.makeBy(BROKEN.length, () => "text:syntax"),
        Arr.makeBy(LOOSE.length, () => "typescript:none"),
      ]);
    }),
  );
});

layer(Parsing)("inspect units", (it) => {
  it.effect("keeps a file of only comments as one text unit", () =>
    Effect.gen(function* comments() {
      const summary = yield* summarize("src/notes.ts", "// one\n/* two\n   three */\n");

      expect([summary.units, summary.comments]).toStrictEqual([["source 1-4"], ["1-1", "2-3"]]);
    }),
  );

  it.effect("returns the exact bytes of each unit", () =>
    Effect.gen(function* exact() {
      const source = "const a = '日本';\nclass B {\n  c() {}\n}\n";
      const inspection = yield* inspected("x.ts", source);
      const bytes = bytesOf(source);

      expect(
        pipe(
          inspection.units,
          Arr.map((unit) => decoded(bytes.subarray(unit.bytes.start, unit.bytes.end))),
        ),
      ).toStrictEqual(["const a = '日本';\n", "class B {\n", "  c() {}\n"]);
    }),
  );
});
