import type { Message, ToolResult, ToolUse } from "@r_masseater/masseater-utils/plugin-kit";
import { Array as Arr, Effect, FileSystem, Option, Schema, String as Str, pipe } from "effect";

import {
  blocksOf,
  contentOf,
  entryOf,
  fieldsOf,
  flagOf,
  objectOf,
  promptOf,
  stringOf,
  textOf,
} from "./transcript-entry.ts";
import type { Fields } from "./transcript-entry.ts";

/** @hime5 cc-jev-teacher.hooks-lib-transcript.call-input-chars */
const CALL_INPUT_CHARS = 300;
/** @hime5 cc-jev-teacher.hooks-lib-transcript.calls-chars */
const CALLS_CHARS = 12_000;
/** @hime5 cc-jev-teacher.hooks-lib-transcript.first */
const FIRST = 0;
/** @hime5 cc-jev-teacher.hooks-lib-transcript.queued-prompt */
const QueuedPrompt = Schema.Struct({
  type: Schema.Literal("queued_command"),
  humanTurn: Schema.Literal(true),
  prompt: Schema.String,
});
const encodeJson = Schema.encodeOption(Schema.fromJsonString(Schema.Unknown));

const allEntries = Effect.fn("allEntries")(function* allEntries(transcriptPath: string) {
  const fs = yield* FileSystem.FileSystem;
  const text = yield* fs.readFileString(transcriptPath);
  return pipe(
    Str.split("\n")(text),
    Arr.flatMap((line) => Option.toArray(entryOf(line))),
  );
});

/** @internal */
export const entriesOf = Effect.fn("entriesOf")(function* entriesOf(transcriptPath: string) {
  const entries = yield* allEntries(transcriptPath);
  const start = pipe(
    entries,
    Arr.findLastIndex((entry) => Option.isSome(promptOf(entry))),
  );
  return Arr.drop(
    entries,
    Option.getOrElse(start, () => FIRST),
  );
});

const queuedOf = (entry: Fields): Option.Option<string> =>
  pipe(
    Option.liftPredicate(entry, (candidate) => stringOf(candidate, "type") === "attachment"),
    Option.flatMap((attachment) =>
      Schema.decodeUnknownOption(QueuedPrompt)(objectOf(attachment, "attachment")),
    ),
    Option.map((queued) => Str.trim(queued.prompt)),
  );

export const instructionOf = (entries: readonly Fields[]): string => {
  const start = pipe(
    entries,
    Arr.findLastIndex((entry) => Option.isSome(promptOf(entry))),
  );
  const prompt = pipe(
    start,
    Option.flatMap((index) => Arr.get(entries, index)),
    Option.flatMap(promptOf),
    Option.toArray,
  );
  const queued = pipe(
    Arr.drop(
      entries,
      Option.getOrElse(start, () => FIRST),
    ),
    Arr.flatMap((entry) => Option.toArray(queuedOf(entry))),
  );
  return Arr.join([...prompt, ...queued], "\n\n");
};

export const stopFeedbackOf = (entries: readonly Fields[]): string =>
  pipe(
    entries,
    Arr.filter((entry) => stringOf(entry, "type") === "user"),
    Arr.map((entry) => textOf(contentOf(entry))),
    Arr.filter(Str.startsWith("Stop hook feedback")),
    Arr.join("\n"),
  );

export const toolUsesOf = (entries: readonly Fields[]): readonly Fields[] =>
  pipe(
    entries,
    Arr.filter((entry) => stringOf(entry, "type") === "assistant"),
    Arr.flatMap((entry) => blocksOf(contentOf(entry))),
    Arr.filter((block) => stringOf(block, "type") === "tool_use"),
  );

export const toolCallsOf = (toolUses: readonly Fields[]): string => {
  const calls = pipe(
    toolUses,
    Arr.map((use) => {
      const input = Option.getOrElse(encodeJson(objectOf(use, "input")), () => "{}");
      return `${stringOf(use, "name")} ${Str.takeLeft(CALL_INPUT_CHARS)(input)}`;
    }),
    Arr.join("\n"),
    Str.takeRight(CALLS_CHARS),
  );
  return pipe(
    Option.liftPredicate(calls, Str.isNonEmpty),
    Option.getOrElse(() => "(none)"),
  );
};

const toolUseOf = (block: Fields): ToolUse => ({
  tool_use_id: stringOf(block, "id"),
  tool: stringOf(block, "name"),
  input: objectOf(block, "input"),
});

const toolResultOf = (block: Fields): ToolResult => ({
  tool_use_id: stringOf(block, "tool_use_id"),
  text: textOf(fieldsOf(block)["content"]),
  isError: flagOf(block, "is_error"),
});

const blocksOfType = (blocks: readonly Fields[], type: string): readonly Fields[] =>
  pipe(
    blocks,
    Arr.filter((block) => stringOf(block, "type") === type),
  );

const roleOf = (entry: Fields): Message["role"] => {
  if (stringOf(entry, "type") === "user") {
    return "user";
  }
  return "assistant";
};

const messageOf = (entry: Fields): Message => {
  const blocks = blocksOf(contentOf(entry));
  const role = roleOf(entry);
  return {
    role,
    text: pipe(
      blocksOfType(blocks, "text"),
      Arr.map((block) => stringOf(block, "text")),
      Arr.join("\n"),
    ),
    toolUses: pipe(blocksOfType(blocks, "tool_use"), Arr.map(toolUseOf)),
    toolResults: pipe(blocksOfType(blocks, "tool_result"), Arr.map(toolResultOf)),
  };
};

const isConversation = (entry: Fields): boolean => {
  const type = stringOf(entry, "type");
  return (type === "user" && !flagOf(entry, "isMeta")) || type === "assistant";
};

/** @internal */
export const messagesOf = Effect.fn("messagesOf")(function* messagesOf(transcriptPath: string) {
  const entries = yield* allEntries(transcriptPath);
  const start = pipe(
    entries,
    Arr.findLastIndex((entry) => flagOf(entry, "isCompactSummary")),
  );
  return pipe(
    Arr.drop(
      entries,
      Option.getOrElse(start, () => FIRST),
    ),
    Arr.filter(isConversation),
    Arr.map(messageOf),
  );
});
