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

/** @hime5 cc-jev-teacher.hooks-code-review.code-extensions */
const CODE_EXTENSIONS: ReadonlySet<string> = new Set([
  ".ts",
  ".tsx",
  ".mts",
  ".cts",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".py",
  ".go",
  ".rs",
  ".rb",
  ".java",
  ".kt",
  ".swift",
  ".cs",
  ".php",
  ".scala",
]);
/** @hime5 cc-jev-teacher.hooks-code-review.glossary-names */
const GLOSSARY_NAMES: ReadonlySet<string> = new Set([
  "context.md",
  "context-map.md",
  "ubiquitous_language.md",
  "glossary.md",
]);
/** @hime5 cc-jev-teacher.hooks-code-review.purpose-names */
const PURPOSE_NAMES: ReadonlySet<string> = new Set(["readme.md", "agents.md", "claude.md"]);
/** @hime5 cc-jev-teacher.hooks-code-review.limit */
const LIMIT = 12_000;
/** @hime5 cc-jev-teacher.hooks-code-review.short-limit */
const SHORT_LIMIT = 2000;
/** @hime5 cc-jev-teacher.hooks-code-review.first */
const FIRST = 0;

const basenameOf = (filePath: string): string =>
  pipe(
    filePath,
    Str.replaceAll("\\", "/"),
    Str.split("/"),
    Arr.last,
    Option.getOrElse(() => ""),
  );

const extensionOf = (filePath: string): string => {
  const name = basenameOf(filePath);
  return pipe(
    Str.lastIndexOf(".")(name),
    Option.filter((dot) => dot > FIRST),
    Option.map((dot) => Str.slice(dot)(name)),
    Option.getOrElse(() => ""),
  );
};

const isCodeFile = (filePath: string): boolean => CODE_EXTENSIONS.has(extensionOf(filePath));

const isGlossaryFile = (filePath: string): boolean => {
  const lower = Str.toLowerCase(basenameOf(filePath));
  return (
    GLOSSARY_NAMES.has(lower) || (Str.startsWith("glossary")(lower) && Str.endsWith(".md")(lower))
  );
};

const isPurposeFile = (filePath: string): boolean =>
  !Str.includes("/")(Str.replaceAll("\\", "/")(filePath)) &&
  PURPOSE_NAMES.has(Str.toLowerCase(filePath));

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
  const glossary = yield* matchingSections(repository, isGlossaryFile, LIMIT);
  const purpose = yield* matchingSections(repository, isPurposeFile, SHORT_LIMIT);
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
  if (!isCodeFile(path) || !present || scratch) {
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
