import type { ToolCallInput, ToolCallResult } from "claude-code";

import { pluginName } from "./engine.ts";
import { fieldsOf } from "./tool-input.ts";
import { Array as Arr, Effect, Option, Predicate, String as Str, pipe } from "./vendor/effect.js";
import { parse } from "./vendor/shell-quote.js";

/** @hime5 cogload.hooks.issue-reply.body-request */
export const BODY_REQUEST = "so that the body alone tells the current state";

/** @hime5 cogload.hooks.issue-reply.separators */
const SEPARATORS: ReadonlySet<string> = new Set([";", "&&", "||", "|", "&", "|&", "(", ")", ";;"]);
/** @hime5 cogload.hooks.issue-reply.field-flags */
const FIELD_FLAGS: ReadonlySet<string> = new Set(["-f", "-F", "--field", "--raw-field"]);
/** @hime5 cogload.hooks.issue-reply.method-flags */
const METHOD_FLAGS: ReadonlySet<string> = new Set(["-X", "--method"]);
/** @hime5 cogload.hooks.issue-reply.step */
const STEP = 1;
/** @hime5 cogload.hooks.issue-reply.issues-offset */
const ISSUES_OFFSET = 3;
/** @hime5 cogload.hooks.issue-reply.number-offset */
const NUMBER_OFFSET = 4;
/** @hime5 cogload.hooks.issue-reply.comments-offset */
const COMMENTS_OFFSET = 5;

const isDigits = (value: string): boolean =>
  Str.isNonEmpty(value) && Arr.every(Arr.fromIterable(value), (char) => char >= "0" && char <= "9");

const pathTextOf = (arg: string): string => {
  if (URL.canParse(arg)) {
    return new URL(arg).pathname;
  }
  return pipe(
    Str.split("?")(arg),
    Arr.head,
    Option.getOrElse(() => arg),
  );
};

const isCommentsEndpoint = (arg: string): boolean => {
  const segments = pipe(
    pathTextOf(arg),
    Str.split("/"),
    Arr.filter((segment) => Str.isNonEmpty(segment)),
  );
  for (let index = 0; index + COMMENTS_OFFSET < segments.length; index += STEP) {
    if (
      segments[index] === "repos" &&
      segments[index + ISSUES_OFFSET] === "issues" &&
      isDigits(segments[index + NUMBER_OFFSET] ?? "") &&
      segments[index + COMMENTS_OFFSET] === "comments"
    ) {
      return true;
    }
  }
  return false;
};

const isReadMethod = (args: readonly string[]): boolean => {
  for (let index = 0; index < args.length; index += STEP) {
    const arg = args[index] ?? "";
    if (METHOD_FLAGS.has(arg) && args[index + STEP] === "GET") {
      return true;
    }
    if (arg === "-XGET" || arg === "--method=GET") {
      return true;
    }
  }
  return false;
};

const hasBodyField = (args: readonly string[]): boolean => {
  for (let index = 0; index < args.length; index += STEP) {
    const arg = args[index] ?? "";
    if (arg === "--input" || Str.startsWith("--input=")(arg)) {
      return true;
    }
    if (FIELD_FLAGS.has(arg) && Str.startsWith("body=")(args[index + STEP] ?? "")) {
      return true;
    }
    if (
      Str.startsWith("-fbody=")(arg) ||
      Str.startsWith("-Fbody=")(arg) ||
      Str.startsWith("--field=body=")(arg) ||
      Str.startsWith("--raw-field=body=")(arg)
    ) {
      return true;
    }
  }
  return false;
};

const isSeparator = (entry: unknown): boolean =>
  typeof entry === "object" &&
  entry !== null &&
  "op" in entry &&
  Predicate.isString(entry.op) &&
  SEPARATORS.has(entry.op);

const simpleCommands = (command: string): readonly (readonly string[])[] => {
  const commands: string[][] = [];
  let current: string[] = [];
  for (const entry of parse(command, (key) => `$${key}`)) {
    if (Predicate.isString(entry)) {
      current.push(entry);
    } else if (isSeparator(entry) && Arr.isReadonlyArrayNonEmpty(current)) {
      commands.push(current);
      current = [];
    }
  }
  if (Arr.isReadonlyArrayNonEmpty(current)) {
    commands.push(current);
  }
  return commands;
};

const programOf = (word: string): string =>
  pipe(
    Str.split("/")(word),
    Arr.last,
    Option.getOrElse(() => ""),
  );

const isGhReplyArgs = (args: readonly string[]): boolean => {
  const [sub, ...rest] = args;
  const [second] = rest;
  if ((sub === "issue" || sub === "pr") && second === "comment") {
    return true;
  }
  if (sub === "api") {
    return (
      pipe(
        rest,
        Arr.some((arg) => isCommentsEndpoint(arg)),
      ) &&
      hasBodyField(rest) &&
      !isReadMethod(rest)
    );
  }
  return false;
};

const isGhReplyCommand = (words: readonly string[]): boolean => {
  const firstIndex = Arr.findFirstIndex(words, (word) => !Str.includes("=")(word));
  if (Option.isNone(firstIndex) || programOf(words[firstIndex.value] ?? "") !== "gh") {
    return false;
  }
  return isGhReplyArgs(Arr.drop(words, firstIndex.value + STEP));
};

const isMcpComment = (tool: string): boolean =>
  Str.startsWith("mcp__")(tool) &&
  Str.includes("github")(tool) &&
  Str.endsWith("__add_issue_comment")(tool);

export const isIssueReply = (event: ToolCallInput): boolean => {
  if (isMcpComment(event.tool)) {
    return true;
  }
  const { command } = fieldsOf(event);
  if (event.tool !== "Bash" || Predicate.isUndefined(command)) {
    return false;
  }
  return Arr.some(simpleCommands(command), isGhReplyCommand);
};

const bodyRequest = (name: string): string =>
  `${name}: you posted a reply on a GitHub issue or pull request. If you wrote that issue or pull request, rewrite its body with what the reply adds ${BODY_REQUEST}, without an addendum or update section, since the edit history keeps how it changed. Then delete the reply.`;

export const withBodyRequest = Effect.fn("withBodyRequest")(function* withBodyRequest(
  event: ToolCallInput,
  result: ToolCallResult,
) {
  if (!isIssueReply(event) || result.isError === true || typeof result.deny === "string") {
    return result;
  }
  const name = yield* pluginName();
  return { ...result, context: [...(result.context ?? []), bodyRequest(name)] };
});
