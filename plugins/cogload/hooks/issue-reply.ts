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

const isDigits = (value: string): boolean =>
  Str.isNonEmpty(value) && Arr.every(Arr.fromIterable(value), (char) => char >= "0" && char <= "9");

const isCommentsEndpoint = (arg: string): boolean => {
  const pathText = URL.canParse(arg)
    ? new URL(arg).pathname
    : pipe(
        Str.split("?")(arg),
        Arr.head,
        Option.getOrElse(() => arg),
      );
  const segments = pipe(pathText, Str.split("/"), Arr.filter(Str.isNonEmpty));
  for (let index = 0; index + 5 < segments.length; index += 1) {
    if (
      segments[index] === "repos" &&
      segments[index + 3] === "issues" &&
      isDigits(segments[index + 4] ?? "") &&
      segments[index + 5] === "comments"
    ) {
      return true;
    }
  }
  return false;
};

const isReadMethod = (args: readonly string[]): boolean => {
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index] ?? "";
    if (METHOD_FLAGS.has(arg) && args[index + 1] === "GET") {
      return true;
    }
    if (arg === "-XGET" || arg === "--method=GET") {
      return true;
    }
  }
  return false;
};

const hasBodyField = (args: readonly string[]): boolean => {
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index] ?? "";
    if (arg === "--input" || Str.startsWith("--input=")(arg)) {
      return true;
    }
    if (FIELD_FLAGS.has(arg) && Str.startsWith("body=")(args[index + 1] ?? "")) {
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

const simpleCommands = (command: string): readonly (readonly string[])[] => {
  const entries = parse(command, (key) => `$${key}`);
  const commands: string[][] = [];
  let current: string[] = [];
  for (const entry of entries) {
    if (Predicate.isString(entry)) {
      current.push(entry);
    } else if ("op" in entry && SEPARATORS.has(entry.op)) {
      if (Arr.isReadonlyArrayNonEmpty(current)) {
        commands.push(current);
        current = [];
      }
    }
  }
  if (Arr.isReadonlyArrayNonEmpty(current)) {
    commands.push(current);
  }
  return commands;
};

const isGhReplyCommand = (words: readonly string[]): boolean => {
  const firstIndex = Arr.findFirstIndex(words, (word) => !Str.includes("=")(word));
  if (Option.isNone(firstIndex)) {
    return false;
  }
  const program = pipe(
    Str.split("/")(words[firstIndex.value] ?? ""),
    Arr.last,
    Option.getOrElse(() => ""),
  );
  if (program !== "gh") {
    return false;
  }
  const args = Arr.drop(words, firstIndex.value + 1);
  const sub = args[0];
  if ((sub === "issue" || sub === "pr") && args[1] === "comment") {
    return true;
  }
  if (sub === "api") {
    const rest = Arr.drop(args, 1);
    return Arr.some(rest, isCommentsEndpoint) && hasBodyField(rest) && !isReadMethod(rest);
  }
  return false;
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
