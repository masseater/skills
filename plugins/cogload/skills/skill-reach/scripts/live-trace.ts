import { posix } from "node:path";

import { Array as Arr, Option, Predicate, Schema, String as Str, pipe } from "effect";
import { parse } from "shell-quote";
import type { ParseEntry } from "shell-quote";

import type { HookOutput, Step, Trace } from "./live-score.ts";

/** @hime5 cogload.skill-reach.live-trace.none */
const NONE = 0;
/** @hime5 cogload.skill-reach.live-trace.target-length */
const TARGET_LENGTH = 1000;
/** @hime5 cogload.skill-reach.live-trace.mutating */
const MUTATING: ReadonlySet<string> = new Set(["Write", "Edit", "MultiEdit", "NotebookEdit"]);
/** @hime5 cogload.skill-reach.live-trace.read-only-programs */
const READ_ONLY_PROGRAMS: ReadonlySet<string> = new Set([
  "ls",
  "cat",
  "head",
  "tail",
  "grep",
  "rg",
  "find",
  "wc",
  "pwd",
  "tree",
  "jq",
  "echo",
  "cd",
  "sort",
  "uniq",
  "cut",
  "basename",
  "dirname",
  "test",
  "true",
]);
/** @hime5 cogload.skill-reach.live-trace.read-only-git-subcommands */
const READ_ONLY_GIT_SUBCOMMANDS: ReadonlySet<string> = new Set([
  "log",
  "status",
  "diff",
  "show",
  "ls-files",
  "grep",
  "rev-parse",
  "branch",
  "remote",
]);
/** @hime5 cogload.skill-reach.live-trace.separators */
const SEPARATORS: ReadonlySet<string> = new Set([";", "&&", "||", "|", "&", "|&", "(", ")", ";;"]);
/** @hime5 cogload.skill-reach.live-trace.redirects */
const REDIRECTS: ReadonlySet<string> = new Set([">", ">>", ">|", "&>", "&>>"]);
/** @hime5 cogload.skill-reach.live-trace.unknowns */
const Unknowns = Schema.Array(Schema.Unknown);
/** @hime5 cogload.skill-reach.live-trace.assistant-message */
const AssistantMessage = Schema.Struct({
  type: Schema.Literal("assistant"),
  message: Schema.Struct({ content: Unknowns }),
});
/** @hime5 cogload.skill-reach.live-trace.api-message */
const ApiMessage = Schema.Struct({ role: Schema.Literal("assistant"), content: Unknowns });
/** @hime5 cogload.skill-reach.live-trace.tool-use */
const ToolUse = Schema.Struct({
  type: Schema.Literal("tool_use"),
  id: Schema.String,
  name: Schema.String,
  input: Schema.Record(Schema.String, Schema.Unknown),
});
/** @hime5 cogload.skill-reach.live-trace.hook-response */
const HookResponse = Schema.Struct({
  type: Schema.Literal("system"),
  subtype: Schema.Literal("hook_response"),
  hook_event: Schema.String,
  hook_name: Schema.String,
  outcome: Schema.String,
  output: Schema.String,
  stdout: Schema.String,
});
/** @hime5 cogload.skill-reach.live-trace.hook-attachment */
const HookAttachment = Schema.Struct({
  type: Schema.Literal("attachment"),
  attachment: Schema.Struct({
    type: Schema.Literal("hook_additional_context"),
    hookEvent: Schema.String,
    hookName: Schema.String,
    content: Schema.Array(Schema.String),
  }),
});
/** @hime5 cogload.skill-reach.live-trace.result */
const Result = Schema.Struct({
  type: Schema.Literal("result"),
  session_id: Schema.String,
  num_turns: Schema.Finite,
  total_cost_usd: Schema.Finite,
  duration_ms: Schema.Finite,
  result: Schema.optionalKey(Schema.String),
  usage: Schema.Struct({
    input_tokens: Schema.Finite,
    output_tokens: Schema.Finite,
    cache_read_input_tokens: Schema.optionalKey(Schema.Finite),
  }),
  permission_denials: Schema.Array(Schema.Struct({ tool_use_id: Schema.String })),
});
const decodeAssistant = Schema.decodeUnknownOption(AssistantMessage);
const decodeApiMessage = Schema.decodeUnknownOption(ApiMessage);
const decodeToolUse = Schema.decodeUnknownOption(ToolUse);
const decodeHook = Schema.decodeUnknownOption(HookResponse);
const decodeHookAttachment = Schema.decodeUnknownOption(HookAttachment);
const decodeResult = Schema.decodeUnknownOption(Result);
const decodeInit = Schema.decodeUnknownOption(
  Schema.Struct({
    type: Schema.Literal("system"),
    subtype: Schema.Literal("init"),
    session_id: Schema.String,
  }),
);
const encodeJson = Schema.encodeOption(Schema.fromJsonString(Schema.Unknown));

type ToolUseBlock = typeof ToolUse.Type;
type ResultMessage = typeof Result.Type;

/** @hime5 cogload.skill-reach.live-trace.empty-usage */
const EMPTY_USAGE = {
  turns: NONE,
  costUsd: NONE,
  durationMs: NONE,
  inputTokens: NONE,
  outputTokens: NONE,
  cacheReadTokens: NONE,
};

const stringIn = (input: Readonly<Record<string, unknown>>, key: string): Option.Option<string> =>
  pipe(Option.fromUndefinedOr(input[key]), Option.filter(Predicate.isString));

const targetOf = (block: ToolUseBlock): string =>
  pipe(
    stringIn(block.input, "skill"),
    Option.orElse(() => stringIn(block.input, "file_path")),
    Option.orElse(() => stringIn(block.input, "command")),
    Option.orElse(() => stringIn(block.input, "pattern")),
    Option.orElse(() => stringIn(block.input, "description")),
    Option.orElse(() => encodeJson(block.input)),
    Option.getOrElse(() => ""),
    Str.takeLeft(TARGET_LENGTH),
  );

const isAssignmentWord = (word: string): boolean => {
  const eq = Str.indexOf("=")(word);
  if (Option.isNone(eq) || eq.value === NONE) {
    return false;
  }
  const name = Str.slice(NONE, eq.value)(word);
  return Arr.every(
    Arr.fromIterable(name),
    (char) =>
      (char >= "A" && char <= "Z") ||
      (char >= "a" && char <= "z") ||
      (char >= "0" && char <= "9") ||
      char === "_",
  );
};

const isReadOnlySegment = (words: readonly string[]): boolean => {
  const firstIndex = Arr.findFirstIndex(words, (word) => !isAssignmentWord(word));
  if (Option.isNone(firstIndex)) {
    return true;
  }
  const program = posix.basename(words[firstIndex.value] ?? "");
  const args = Arr.drop(words, firstIndex.value + 1);
  if (READ_ONLY_PROGRAMS.has(program)) {
    return true;
  }
  if (program === "sed") {
    return Option.contains(Arr.head(args), "-n");
  }
  if (program === "git") {
    return Option.exists(Arr.head(args), (sub) => READ_ONLY_GIT_SUBCOMMANDS.has(sub));
  }
  return false;
};

const readsOnly = (command: string): boolean => {
  const lines = pipe(command, Str.split("\n"), Arr.map(Str.trim), Arr.filter(Str.isNonEmpty));
  if (Arr.isReadonlyArrayEmpty(lines)) {
    return false;
  }
  for (const line of lines) {
    const entries: readonly ParseEntry[] = parse(line, (key) => `$${key}`);
    const segments: string[][] = [];
    let current: string[] = [];
    let redirecting = false;
    for (const entry of entries) {
      if (Predicate.isString(entry)) {
        if (redirecting) {
          if (entry !== "/dev/null") {
            return false;
          }
          redirecting = false;
        } else {
          current.push(entry);
        }
      } else if ("op" in entry) {
        if (REDIRECTS.has(entry.op)) {
          if (current.length > NONE && current[current.length - 1] === "2") {
            current.pop();
          }
          redirecting = true;
        } else if (SEPARATORS.has(entry.op)) {
          if (Arr.isReadonlyArrayNonEmpty(current)) {
            segments.push(current);
            current = [];
          }
          redirecting = false;
        }
      }
    }
    if (redirecting) {
      return false;
    }
    if (Arr.isReadonlyArrayNonEmpty(current)) {
      segments.push(current);
    }
    if (!Arr.every(segments, isReadOnlySegment)) {
      return false;
    }
  }
  return true;
};

/** @internal */
export const mutates = (tool: string, input: Readonly<Record<string, unknown>>): boolean => {
  if (MUTATING.has(tool)) {
    return true;
  }
  return tool === "Bash" && !Option.exists(stringIn(input, "command"), readsOnly);
};

/** @internal */
export const readsOf = (
  tool: string,
  input: Readonly<Record<string, unknown>>,
): readonly string[] => {
  if (tool === "Skill") {
    return Option.toArray(stringIn(input, "skill"));
  }
  if (tool === "Read") {
    return Option.toArray(stringIn(input, "file_path"));
  }
  if (tool !== "Bash" || mutates(tool, input)) {
    return [];
  }
  return pipe(
    stringIn(input, "command"),
    Option.map((command) => {
      const entries: readonly ParseEntry[] = parse(command, (key) => `$${key}`);
      return pipe(
        entries,
        Arr.filter(Predicate.isString),
        Arr.filter((word) => posix.extname(word) === ".md"),
      );
    }),
    Option.getOrElse((): readonly string[] => []),
  );
};

const toolUsesIn = (message: unknown): readonly ToolUseBlock[] =>
  pipe(
    decodeAssistant(message),
    Option.map((assistant) => assistant.message),
    Option.orElse(() => decodeApiMessage(message)),
    Option.map((assistant) =>
      pipe(
        assistant.content,
        Arr.map((block) => decodeToolUse(block)),
        Arr.getSomes,
      ),
    ),
    Option.getOrElse((): readonly ToolUseBlock[] => []),
  );

const hookOf = (message: unknown): Option.Option<HookOutput> =>
  pipe(
    decodeHook(message),
    Option.map((hook) => ({
      event: hook.hook_event,
      name: hook.hook_name,
      outcome: hook.outcome,
      text: `${hook.output}\n${hook.stdout}`,
    })),
    Option.orElse(() =>
      pipe(
        decodeHookAttachment(message),
        Option.map(({ attachment }) => ({
          event: attachment.hookEvent,
          name: attachment.hookName,
          outcome: "success",
          text: attachment.content.join("\n"),
        })),
      ),
    ),
  );

const stepsOf = (messages: readonly unknown[], denied: ReadonlySet<string>): readonly Step[] =>
  pipe(
    messages,
    Arr.flatMap(toolUsesIn),
    Arr.map((block): Step => ({
      tool: block.name,
      target: targetOf(block),
      mutates: mutates(block.name, block.input),
      denied: denied.has(block.id),
      reads: readsOf(block.name, block.input),
    })),
  );

const deniedIn = (result: Option.Option<ResultMessage>): ReadonlySet<string> =>
  new Set(
    pipe(
      Option.toArray(result),
      Arr.flatMap((found) => found.permission_denials),
      Arr.map((denial) => denial.tool_use_id),
    ),
  );

/** @internal */
export const traceOf = (id: string, messages: readonly unknown[]): Trace => {
  const result = pipe(
    messages,
    Arr.map((message) => decodeResult(message)),
    Arr.getSomes,
    Arr.head,
  );
  return {
    id,
    error: "",
    session: pipe(
      result,
      Option.map((found) => found.session_id),
      Option.orElse(() =>
        pipe(
          messages,
          Arr.map((message) => decodeInit(message)),
          Arr.getSomes,
          Arr.head,
          Option.map((init) => init.session_id),
        ),
      ),
      Option.getOrElse(() => ""),
    ),
    steps: stepsOf(messages, deniedIn(result)),
    hooks: pipe(messages, Arr.map(hookOf), Arr.getSomes),
    reply: Option.match(result, { onNone: () => "", onSome: (found) => found.result ?? "" }),
    usage: Option.match(result, {
      onNone: () => EMPTY_USAGE,
      onSome: (found) => ({
        turns: found.num_turns,
        costUsd: found.total_cost_usd,
        durationMs: found.duration_ms,
        inputTokens: found.usage.input_tokens,
        outputTokens: found.usage.output_tokens,
        cacheReadTokens: found.usage.cache_read_input_tokens ?? NONE,
      }),
    }),
  };
};
