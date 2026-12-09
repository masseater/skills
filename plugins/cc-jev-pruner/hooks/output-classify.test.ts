import { expect, test } from "claude-code/testing";

import { jsonText } from "./backend.ts";
import type { Engine } from "./engine.ts";
import { classifyOutput } from "./output-classify.ts";
import type { TrimFailure } from "./output-trim.ts";
import {
  counted,
  joined,
  linesOf,
  NONE,
  repeated,
  runTest,
  scoringAll,
  splitLines,
  trim,
} from "./output.test.support.ts";
import { estimateTokens } from "./tokens.ts";
import { Array as Arr, Effect, pipe } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-output-classify-test.min-tokens */
const MIN_TOKENS = 10_000;
/** @hime5 cc-jev-pruner.hooks-output-classify-test.lines */
const LINES = 200;
/** @hime5 cc-jev-pruner.hooks-output-classify-test.words */
const WORDS = 30;

/** @hime5 cc-jev-pruner.hooks-output-classify-test.noise */
const NOISE = joined(
  linesOf(LINES, (index) => `${String(index)}: ${repeated("cached unchanged ", WORDS)}`),
);

/** @hime5 cc-jev-pruner.hooks-output-classify-test.build */
const BUILD = [
  "npm run build",
  "npm test -- --verbose",
  "npm ci",
  "npm install",
  "pnpm run test:unit",
  "pnpm build",
  "yarn install",
  "bun test",
  "CI=true npm run build",
  'LABEL="local build" npm test',
  "/usr/local/bin/npm run build",
  "./node_modules/.bin/vitest run",
  "make -j4",
  "ninja",
  "cmake --build build",
  "pytest -v",
  "cargo test",
  "go build ./...",
  "./gradlew test",
  "mvn test",
] as const;

/** @hime5 cc-jev-pruner.hooks-output-classify-test.search */
const SEARCH = [
  "rg -n auth src",
  'grep -R "user name" src',
  "git grep auth",
  'find src -name "*.ts"',
  "fd config",
  "head -n 300 app.ts",
  "tail -n 500 build.log",
  "sed -n '1,500p' app.ts",
  "/usr/bin/grep auth app.ts",
] as const;

/** @hime5 cc-jev-pruner.hooks-output-classify-test.unknown */
const UNKNOWN = [
  "custom-check",
  "npm run publish",
  "npm run rebuild",
  "npm view package",
  "echo npm test",
  'printf "rg auth src"',
  'bash -c "npm test"',
  "npm test && rg auth src",
  "rg auth src | sort",
  "npm test\nrg auth src",
  "npm test > results.txt",
  "echo $(npm test)",
  "env -i npm test",
  "cd app && npm test",
  "npm exec custom-script",
] as const;

/** @hime5 cc-jev-pruner.hooks-output-classify-test.document */
const DOCUMENT = [
  "cat file.txt",
  " bat file.txt",
  "jq . file.json",
  "yq . file.yaml",
  "git diff",
  "git show HEAD",
  "base64 data",
  "openssl x509 -in cert.pem",
  "/usr/bin/cat file.txt",
  "LANG=C /usr/bin/diff a b",
  "cd app && cat file.txt",
  "npm test | jq .",
] as const;

const categoriesOf = (commands: readonly string[]): readonly string[] =>
  pipe(
    commands,
    Arr.map((command) => classifyOutput(command, NOISE)),
  );

const all = (commands: readonly string[], category: string): readonly string[] =>
  pipe(
    commands,
    Arr.map(() => category),
  );

test("build, install and test logs are recognized", () => {
  expect(categoriesOf(BUILD)).toEqual(all(BUILD, "build"));
});

test("search results and excerpts are recognized", () => {
  expect(categoriesOf(SEARCH)).toEqual(all(SEARCH, "search"));
});

test("unknown or compound commands get general guidance", () => {
  expect(categoriesOf(UNKNOWN)).toEqual(all(UNKNOWN, "unknown"));
});

test("bracketed log messages are not taken for a JSON document", () => {
  expect(classifyOutput("npm test", `[test] started\n${NOISE}`)).toBe("build");
});

const untouched = (
  command: string,
  output: string,
): Effect.Effect<readonly unknown[], TrimFailure, Engine> =>
  Effect.gen(function* kept() {
    const jev = yield* counted(scoringAll(NONE));
    const result = yield* trim({ command, goal: "", output }, jev.ask);
    const calls = yield* jev.calls;
    return [
      estimateTokens(output) > MIN_TOKENS,
      classifyOutput(command, output),
      result.output === output,
      result.trimmed,
      calls,
    ];
  });

/** @hime5 cc-jev-pruner.hooks-output-classify-test.document-state */
const DOCUMENT_STATE = [true, "document", true, false, NONE];

test("whole-document commands are left alone", () =>
  runTest(
    Effect.gen(function* documents() {
      const results = yield* Effect.all(
        pipe(
          DOCUMENT,
          Arr.map((command) => untouched(command, NOISE)),
        ),
        { concurrency: 1 },
      );

      expect(results).toEqual(
        pipe(
          DOCUMENT,
          Arr.map(() => DOCUMENT_STATE),
        ),
      );
    }),
  ));

/** @hime5 cc-jev-pruner.hooks-output-classify-test.noise-lines */
const NOISE_LINES = splitLines(NOISE);

/** @hime5 cc-jev-pruner.hooks-output-classify-test.formatted */
const FORMATTED = [
  jsonText({ items: NOISE_LINES }),
  jsonText(NOISE_LINES),
  `diff --git a/file b/file\n--- a/file\n+++ b/file\n@@ -1 +1 @@\n${NOISE}`,
  `<?xml version="1.0"?><log>${NOISE}</log>`,
  `---\nlog: |\n${NOISE}`,
] as const;

test("an output format wins over a build command", () =>
  runTest(
    Effect.gen(function* formats() {
      const results = yield* Effect.all(
        pipe(
          FORMATTED,
          Arr.map((output) => untouched("npm run build", output)),
        ),
        { concurrency: 1 },
      );

      expect(results).toEqual(
        pipe(
          FORMATTED,
          Arr.map(() => DOCUMENT_STATE),
        ),
      );
    }),
  ));
