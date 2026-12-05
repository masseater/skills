import { jsonParsed } from "./backend.ts";
import { classifyInformation } from "./bash-retention.ts";
import { estimateTokens } from "./tokens.ts";
import { Array as Arr, Option, String as Str, pipe } from "./vendor/effect.js";

export const MIN_OUTPUT_TOKENS = 10_000;
const BINARY_SAMPLE_CHARS = 4000;
const BINARY_CONTROL_RATIO = 0.05;
const TAB = 9;
const CARRIAGE_RETURN = 13;
const SPACE = 32;
const DELETE = 127;
const FIRST = 0;

export type OutputCategory = "build" | "search" | "document" | "unknown";

const MARKUP_HEADS = ["<?xml", "<!DOCTYPE", "---\n"] as const;
const MARKUP_TAG = /^<[A-Za-z_][\w:.-]*(?:\s|\/?>)/u;
const DIFF_LINE = /^diff --git |^--- |^@@ /mu;
const DOCUMENT_COMMAND = /^(?:cat|bat|jq|yq|diff|git\s+(?:diff|show)|base64|openssl)(?:\s|$)/u;
const PIPED_DOCUMENT_COMMAND =
  /(?:^|[|;&]\s*)(?:cat|bat|jq|yq|git\s+(?:diff|show)|base64|openssl)\b/u;
const COMPOUND = /[\r\n|;&<>`$\\]/u;
const ASSIGNMENTS = /^(?:[A-Za-z_]\w*=(?:[^\s'"]+|'[^']*'|"[^"]*")\s+)*/u;
const DIRECTORY = /^(?:\/?[\w.-]+\/)+/u;
const SEARCH_COMMAND = /^(?:rg|grep|egrep|fgrep|find|fd|head|tail|sed|git\s+grep)(?:\s|$)/u;
const BUILD_COMMANDS = [
  /^(?:make|gmake|ninja|pytest|jest|vitest|ctest|mvn|gradle|gradlew)(?:\s|$)/u,
  /^(?:npm|pnpm|yarn|bun)\s+(?:(?:run\s+)?(?:build|test|lint|typecheck|check)(?::[\w-]+)*|install|ci|add)(?:\s|$)/u,
  /^(?:cargo|go)\s+(?:build|test|check|clippy|install)(?:\s|$)/u,
  /^cmake\s+--build(?:\s|$)/u,
] as const;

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

export const simpleCommand = (command: string): string => {
  if (COMPOUND.test(command)) {
    return "";
  }
  return pipe(Str.trim(command), Str.replace(ASSIGNMENTS, ""), Str.replace(DIRECTORY, ""));
};

const looksMarkup = (head: string, output: string): boolean =>
  pipe(
    MARKUP_HEADS,
    Arr.some((prefix) => Str.startsWith(prefix)(head)),
  ) ||
  MARKUP_TAG.test(head) ||
  DIFF_LINE.test(output);

export const looksStructured = (command: string, output: string): boolean => {
  const head = Str.trimStart(output);
  const jsonHead = Str.startsWith("{")(head) || Str.startsWith("[")(head);
  if (jsonHead && parsesAsJson(output)) {
    return true;
  }
  return (
    looksMarkup(head, output) ||
    DOCUMENT_COMMAND.test(simpleCommand(command)) ||
    PIPED_DOCUMENT_COMMAND.test(command)
  );
};

export const classifyOutput = (command: string, output: string): OutputCategory => {
  if (looksStructured(command, output) || classifyInformation(output) === "reference") {
    return "document";
  }
  const simple = simpleCommand(command);
  if (SEARCH_COMMAND.test(simple)) {
    return "search";
  }
  const build = pipe(
    BUILD_COMMANDS,
    Arr.some((pattern) => pattern.test(simple)),
  );
  if (build) {
    return "build";
  }
  return "unknown";
};
