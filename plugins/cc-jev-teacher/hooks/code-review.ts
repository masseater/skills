import { runHook } from "@r_masseater/agent-effect-plugins";
import { noul } from "@typesafe-ai/sdk";
import { Array as Arr, Effect, Option, Path, String as Str, pipe } from "effect";

import {
  existing,
  matchingSections,
  readText,
  postToolTeacher,
  toolFields,
  checkOf,
  failedOf,
  reportOf,
  repositoryOf,
  isScratch,
  stringOf,
} from "./lib/index.ts";
import type { Repository, Fields } from "./lib/index.ts";

/** @hime5 cc-jev-teacher.hooks-code-review.code-file */
const CODE_FILE = /\.(?:ts|tsx|mts|cts|js|jsx|mjs|cjs|py|go|rs|rb|java|kt|swift|cs|php|scala)$/u;
/** @hime5 cc-jev-teacher.hooks-code-review.glossary-file */
const GLOSSARY_FILE =
  /(?:^|\/)(?:CONTEXT|CONTEXT-MAP|UBIQUITOUS_LANGUAGE|GLOSSARY)\.md$|(?:^|\/)glossary[^/]*\.md$/iu;
/** @hime5 cc-jev-teacher.hooks-code-review.purpose-file */
const PURPOSE_FILE = /^(?:README|AGENTS|CLAUDE)\.md$/iu;
/** @hime5 cc-jev-teacher.hooks-code-review.limit */
const LIMIT = 12_000;
/** @hime5 cc-jev-teacher.hooks-code-review.short-limit */
const SHORT_LIMIT = 2000;
/** @hime5 cc-jev-teacher.hooks-code-review.first */
const FIRST = 0;

/** @hime5 cc-jev-teacher.hooks-code-review.checks */
const checks = {
  mechanismName: checkOf(
    noul(
      "Does `written` name a domain concept of the project (see `purpose` and `glossary`) by what the code does to it, such as a name built from Processor, Handler, Manager, Data, Info, or handle/process/do, instead of by what the concept is called in the domain? Also count names that use a different word for a concept `glossary` already names. Code whose subject is the mechanism itself (HTTP, database, CLI, file system, framework glue, generic utilities), and names that `written` only uses without defining, do not count.",
    ),
    "業務上の概念に、処理内容ベースの名前（Processor や Handler など）を付けています。業務の言葉とコードを対応付けられるよう、その領域で実際に呼ばれている名前を付けてください。domain-naming スキルに従ってください。",
  ),
  complexValidation: checkOf(
    noul(
      "Does `written` check the shape or values of data (input, JSON, config, API responses, tool input) with complex hand-written conditions, such as chains of typeof / instanceof / in checks, several && or || clauses over fields, or nested null and range checks, where a validation library schema would express the same rules simply? A single simple check does not count.",
    ),
    "複雑な条件式でデータを検証しています。何を受け付けるかが一目で分かるよう、バリデーションライブラリを使って簡潔に検証してください。",
  ),
};

const writtenOf = (toolName: string, fields: Fields): string => {
  if (toolName === "Write") {
    return stringOf(fields, "content");
  }
  return stringOf(fields, "new_string");
};

const stateOf = Effect.fn("stateOf")(function* stateOf(
  repository: Repository,
  path: string,
  written: string,
) {
  const paths = yield* Path.Path;
  const file = paths.relative(repository.root, path);
  const code = yield* readText(path);
  const glossary = yield* matchingSections(repository, GLOSSARY_FILE, LIMIT);
  const purpose = yield* matchingSections(repository, PURPOSE_FILE, SHORT_LIMIT);
  const neighbors = pipe(
    repository.files,
    Arr.filter((other) => paths.dirname(other) === paths.dirname(file)),
    Arr.join("\n"),
    Str.slice(FIRST, SHORT_LIMIT),
  );
  return {
    file,
    code: Str.slice(FIRST, LIMIT)(code),
    written: Str.slice(FIRST, LIMIT)(written),
    glossary,
    purpose,
    neighbors,
  };
});

const repositoryFor = Effect.fn("repositoryFor")(function* repositoryFor(path: string) {
  const present = yield* existing(path);
  const scratch = yield* isScratch(path);
  if (!CODE_FILE.test(path) || !present || scratch) {
    return Option.none<Repository>();
  }
  return yield* repositoryOf(path);
});

/**
 * @hime5 cc-jev-teacher.hooks-code-review.code-review
 * @internal
 */
export const codeReview = postToolTeacher(
  "code-review",
  { entry: import.meta.url, matcher: String.raw`^(Write|Edit)$` },
  ({ input, jev }) =>
    Effect.gen(function* codeReviewRun() {
      const fields = toolFields(input);
      const path = stringOf(fields, "file_path");
      const repository = yield* repositoryFor(path);
      if (Option.isNone(repository)) {
        return Option.none<string>();
      }
      const state = yield* stateOf(repository.value, path, writtenOf(input.tool_name, fields));
      const failed = yield* failedOf(jev, state, checks);
      return reportOf(failed, `${path} を直してください。`);
    }),
);

if (import.meta.main) {
  runHook(codeReview, "cc-jev-teacher");
}
