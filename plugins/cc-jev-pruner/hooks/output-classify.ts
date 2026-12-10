import { jsonParsed } from "./backend.ts";
import { classifyInformation } from "./bash-retention.ts";
import { estimateTokens } from "./tokens.ts";
import { Array as Arr, Option, Predicate, String as Str, pipe } from "./vendor/effect.js";
import { basename } from "./vendor/pathe.js";
import { parse } from "./vendor/shell-quote.js";

/** @hime5 cc-jev-pruner.hooks-output-classify.min-output-tokens */
export const MIN_OUTPUT_TOKENS = 10_000;
/** @hime5 cc-jev-pruner.hooks-output-classify.binary-sample-chars */
const BINARY_SAMPLE_CHARS = 4000;
/** @hime5 cc-jev-pruner.hooks-output-classify.binary-control-ratio */
const BINARY_CONTROL_RATIO = 0.05;
/** @hime5 cc-jev-pruner.hooks-output-classify.tab */
const TAB = 9;
/** @hime5 cc-jev-pruner.hooks-output-classify.carriage-return */
const CARRIAGE_RETURN = 13;
/** @hime5 cc-jev-pruner.hooks-output-classify.space */
const SPACE = 32;
/** @hime5 cc-jev-pruner.hooks-output-classify.delete */
const DELETE = 127;
/** @hime5 cc-jev-pruner.hooks-output-classify.first */
const FIRST = 0;

/** @hime5 cc-jev-pruner.hooks-output-classify.output-category */
export type OutputCategory = "build" | "search" | "document" | "unknown";

/** @hime5 cc-jev-pruner.hooks-output-classify.markup-heads */
const MARKUP_HEADS = ["<?xml", "<!DOCTYPE", "---\n"] as const;
/** @hime5 cc-jev-pruner.hooks-output-classify.diff-heads */
const DIFF_HEADS = ["diff --git ", "--- ", "@@ "] as const;
/** @hime5 cc-jev-pruner.hooks-output-classify.compound-chars */
const COMPOUND_CHARS: ReadonlySet<string> = new Set([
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
const SEPARATORS: ReadonlySet<string> = new Set([";", "&&", "||", "|", "&", "|&", "(", ")", ";;"]);
/** @hime5 cc-jev-pruner.hooks-output-classify.document-programs */
const DOCUMENT_PROGRAMS: ReadonlySet<string> = new Set([
  "cat",
  "bat",
  "jq",
  "yq",
  "diff",
  "base64",
  "openssl",
]);
/** @hime5 cc-jev-pruner.hooks-output-classify.piped-document-programs */
const PIPED_DOCUMENT_PROGRAMS: ReadonlySet<string> = new Set([
  "cat",
  "bat",
  "jq",
  "yq",
  "base64",
  "openssl",
]);
/** @hime5 cc-jev-pruner.hooks-output-classify.search-programs */
const SEARCH_PROGRAMS: ReadonlySet<string> = new Set([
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
const DIRECT_BUILD_PROGRAMS: ReadonlySet<string> = new Set([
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
const JS_RUNNERS: ReadonlySet<string> = new Set(["npm", "pnpm", "yarn", "bun"]);
/** @hime5 cc-jev-pruner.hooks-output-classify.js-build-scripts */
const JS_BUILD_SCRIPTS: ReadonlySet<string> = new Set([
  "build",
  "test",
  "lint",
  "typecheck",
  "check",
]);
/** @hime5 cc-jev-pruner.hooks-output-classify.js-direct-subcommands */
const JS_DIRECT_SUBCOMMANDS: ReadonlySet<string> = new Set(["install", "ci", "add"]);
/** @hime5 cc-jev-pruner.hooks-output-classify.native-build-subcommands */
const NATIVE_BUILD_SUBCOMMANDS: ReadonlySet<string> = new Set([
  "build",
  "test",
  "check",
  "clippy",
  "install",
]);

export const exceedsOutputThreshold = (output: string, minTokens: number): boolean =>
  estimateTokens(output) > Math.max(MIN_OUTPUT_TOKENS, minTokens);

const isControl = (code: number): boolean =>
  code < TAB || (code > CARRIAGE_RETURN && code < SPACE) || code === DELETE;

export const looksBinary = (output: string): boolean => {
  if (Str.includes("\u0000")(output)) {
    return true;
  }
  const sample = Str.slice(FIRST, BINARY_SAMPLE_CHARS)(output);
  const control = pipe(
    Arr.fromIterable(sample),
    Arr.filter((char) =>
      Str.codePointAt(FIRST)(char).pipe(
        Option.getOrElse(() => FIRST),
        isControl,
      ),
    ),
  ).length;
  return control > Str.length(sample) * BINARY_CONTROL_RATIO;
};

const parsesAsJson = (output: string): boolean => Option.isSome(jsonParsed(output));

const isAsciiLetter = (char: string): boolean =>
  (char >= "A" && char <= "Z") || (char >= "a" && char <= "z");

const isAsciiDigit = (char: string): boolean => char >= "0" && char <= "9";

const isAssignmentWord = (word: string): boolean => {
  const eq = Str.indexOf("=")(word);
  if (Option.isNone(eq) || eq.value === FIRST) {
    return false;
  }
  const name = Str.slice(FIRST, eq.value)(word);
  const chars = Arr.fromIterable(name);
  return (
    Arr.head(chars).pipe(Option.exists((first) => isAsciiLetter(first) || first === "_")) &&
    Arr.every(chars, (char) => isAsciiLetter(char) || isAsciiDigit(char) || char === "_")
  );
};

const hasCompoundChar = (command: string): boolean =>
  Arr.some(Arr.fromIterable(command), (char) => COMPOUND_CHARS.has(char));

const commandSegments = (command: string): readonly (readonly string[])[] => {
  const entries = parse(command, (key) => `$${key}`);
  const segments: string[][] = [];
  let current: string[] = [];
  for (const entry of entries) {
    if (Predicate.isString(entry)) {
      current.push(entry);
    } else if ("op" in entry && SEPARATORS.has(entry.op)) {
      if (Arr.isReadonlyArrayNonEmpty(current)) {
        segments.push(current);
        current = [];
      }
    }
  }
  if (Arr.isReadonlyArrayNonEmpty(current)) {
    segments.push(current);
  }
  return segments;
};

const programAndArgs = (
  words: readonly string[],
): Option.Option<{ readonly program: string; readonly args: readonly string[] }> =>
  pipe(
    Arr.findFirstIndex(words, (word) => !isAssignmentWord(word)),
    Option.map((index) => ({
      program: basename(words[index] ?? ""),
      args: Arr.drop(words, index + 1),
    })),
  );

export const simpleCommand = (command: string): string => {
  if (hasCompoundChar(command)) {
    return "";
  }
  const segments = commandSegments(command);
  if (segments.length !== 1) {
    return "";
  }
  return pipe(
    programAndArgs(segments[FIRST] ?? []),
    Option.map(({ program, args }) => Arr.join([program, ...args], " ")),
    Option.getOrElse(() => ""),
  );
};

const looksMarkupTag = (head: string): boolean => {
  if (!Str.startsWith("<")(head) || head.length < 3) {
    return false;
  }
  const first = head[1] ?? "";
  if (!isAsciiLetter(first) && first !== "_") {
    return false;
  }
  let pos = 2;
  while (pos < head.length) {
    const ch = head[pos] ?? "";
    if (
      isAsciiLetter(ch) ||
      isAsciiDigit(ch) ||
      ch === "_" ||
      ch === ":" ||
      ch === "." ||
      ch === "-"
    ) {
      pos += 1;
      continue;
    }
    return (
      ch === " " ||
      ch === "\t" ||
      ch === "\n" ||
      ch === "\r" ||
      ch === ">" ||
      head.startsWith("/>", pos)
    );
  }
  return false;
};

const hasDiffLine = (output: string): boolean =>
  pipe(
    Str.split("\n")(output),
    Arr.some((line) => Arr.some(DIFF_HEADS, (prefix) => Str.startsWith(prefix)(line))),
  );

const looksMarkup = (head: string, output: string): boolean =>
  pipe(
    MARKUP_HEADS,
    Arr.some((prefix) => Str.startsWith(prefix)(head)),
  ) ||
  looksMarkupTag(head) ||
  hasDiffLine(output);

const isDocumentSegment = (words: readonly string[], allowDiff: boolean): boolean =>
  Option.exists(programAndArgs(words), ({ program, args }) => {
    if (allowDiff ? DOCUMENT_PROGRAMS.has(program) : PIPED_DOCUMENT_PROGRAMS.has(program)) {
      return true;
    }
    if (program === "git") {
      return Option.exists(Arr.head(args), (sub) => sub === "diff" || sub === "show");
    }
    return false;
  });

const isSearchSegment = (words: readonly string[]): boolean =>
  Option.exists(programAndArgs(words), ({ program, args }) => {
    if (SEARCH_PROGRAMS.has(program)) {
      return true;
    }
    return program === "git" && Option.contains(Arr.head(args), "grep");
  });

const isJsBuildScript = (name: string): boolean => {
  const head = pipe(
    Str.split(":")(name),
    Arr.head,
    Option.getOrElse(() => name),
  );
  return JS_BUILD_SCRIPTS.has(head);
};

const isBuildSegment = (words: readonly string[]): boolean =>
  Option.exists(programAndArgs(words), ({ program, args }) => {
    if (DIRECT_BUILD_PROGRAMS.has(program)) {
      return true;
    }
    if (JS_RUNNERS.has(program)) {
      const first = args[FIRST] ?? "";
      if (JS_DIRECT_SUBCOMMANDS.has(first)) {
        return true;
      }
      const script = first === "run" ? (args[1] ?? "") : first;
      return isJsBuildScript(script);
    }
    if (program === "cargo" || program === "go") {
      return Option.exists(Arr.head(args), (sub) => NATIVE_BUILD_SUBCOMMANDS.has(sub));
    }
    return program === "cmake" && Option.contains(Arr.head(args), "--build");
  });

export const looksStructured = (command: string, output: string): boolean => {
  const head = Str.trimStart(output);
  const jsonHead = Str.startsWith("{")(head) || Str.startsWith("[")(head);
  if (jsonHead && parsesAsJson(output)) {
    return true;
  }
  if (looksMarkup(head, output)) {
    return true;
  }
  const segments = commandSegments(command);
  const isSimple = !hasCompoundChar(command) && segments.length === 1;
  if (isSimple && isDocumentSegment(segments[FIRST] ?? [], true)) {
    return true;
  }
  return Arr.some(segments, (segment) => isDocumentSegment(segment, false));
};

export const classifyOutput = (command: string, output: string): OutputCategory => {
  if (looksStructured(command, output) || classifyInformation(output) === "reference") {
    return "document";
  }
  if (hasCompoundChar(command)) {
    return "unknown";
  }
  const segments = commandSegments(command);
  if (segments.length !== 1) {
    return "unknown";
  }
  const only = segments[FIRST] ?? [];
  if (isSearchSegment(only)) {
    return "search";
  }
  if (isBuildSegment(only)) {
    return "build";
  }
  return "unknown";
};
