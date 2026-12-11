/** @hime5 cc-jev-pruner.hooks-output-classify.markup-heads */
export const MARKUP_HEADS = ["<?xml", "<!DOCTYPE", "---\n"] as const;
/** @hime5 cc-jev-pruner.hooks-output-classify.diff-heads */
export const DIFF_HEADS = ["diff --git ", "--- ", "@@ "] as const;
/** @hime5 cc-jev-pruner.hooks-output-classify.compound-chars */
export const COMPOUND_CHARS: ReadonlySet<string> = new Set([
  "\r",
  "\n",
  "|",
  ";",
  "&",
  "<",
  ">",
  "`",
  "$",
  "\\",
]);
/** @hime5 cc-jev-pruner.hooks-output-classify.separators */
export const SEPARATORS: ReadonlySet<string> = new Set([
  ";",
  "&&",
  "||",
  "|",
  "&",
  "|&",
  "(",
  ")",
  ";;",
]);
/** @hime5 cc-jev-pruner.hooks-output-classify.document-programs */
export const DOCUMENT_PROGRAMS: ReadonlySet<string> = new Set([
  "cat",
  "bat",
  "jq",
  "yq",
  "diff",
  "base64",
  "openssl",
]);
/** @hime5 cc-jev-pruner.hooks-output-classify.piped-document-programs */
export const PIPED_DOCUMENT_PROGRAMS: ReadonlySet<string> = new Set([
  "cat",
  "bat",
  "jq",
  "yq",
  "base64",
  "openssl",
]);
/** @hime5 cc-jev-pruner.hooks-output-classify.search-programs */
export const SEARCH_PROGRAMS: ReadonlySet<string> = new Set([
  "rg",
  "grep",
  "egrep",
  "fgrep",
  "find",
  "fd",
  "head",
  "tail",
  "sed",
]);
/** @hime5 cc-jev-pruner.hooks-output-classify.direct-build-programs */
export const DIRECT_BUILD_PROGRAMS: ReadonlySet<string> = new Set([
  "make",
  "gmake",
  "ninja",
  "pytest",
  "jest",
  "vitest",
  "ctest",
  "mvn",
  "gradle",
  "gradlew",
]);
/** @hime5 cc-jev-pruner.hooks-output-classify.js-runners */
export const JS_RUNNERS: ReadonlySet<string> = new Set(["npm", "pnpm", "yarn", "bun"]);
/** @hime5 cc-jev-pruner.hooks-output-classify.js-build-scripts */
export const JS_BUILD_SCRIPTS: ReadonlySet<string> = new Set([
  "build",
  "test",
  "lint",
  "typecheck",
  "check",
]);
/** @hime5 cc-jev-pruner.hooks-output-classify.js-direct-subcommands */
export const JS_DIRECT_SUBCOMMANDS: ReadonlySet<string> = new Set(["install", "ci", "add"]);
/** @hime5 cc-jev-pruner.hooks-output-classify.native-build-subcommands */
export const NATIVE_BUILD_SUBCOMMANDS: ReadonlySet<string> = new Set([
  "build",
  "test",
  "check",
  "clippy",
  "install",
]);
