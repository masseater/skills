import { Array as Arr, Effect, FileSystem, Option, Schema, String as Str, pipe } from "effect";

import { NOTHING_READ, mergeReads } from "./reads.ts";
import type { Reads } from "./reads.ts";
import { readsStyleNow } from "./require-style.ts";
import { readsUsecaseNow } from "./require-usecase.ts";

/** @hime5 mstyle.hooks.lib.transcript-reads.tool-use */
const ToolUse = Schema.Struct({
  type: Schema.Literal("tool_use"),
  name: Schema.String,
  input: Schema.Unknown,
});

/** @hime5 mstyle.hooks.lib.transcript-reads.assistant-line */
const AssistantLine = Schema.Struct({
  type: Schema.Literal("assistant"),
  message: Schema.Struct({ content: Schema.Array(Schema.Unknown) }),
});

const decodeLine = Schema.decodeUnknownOption(Schema.fromJsonString(AssistantLine));
const decodeToolUse = Schema.decodeUnknownOption(ToolUse);

const readsOfLine = (raw: string): Reads =>
  pipe(
    decodeLine(raw),
    Option.map((line) =>
      pipe(
        line.message.content,
        Arr.map((block) => decodeToolUse(block)),
        Arr.getSomes,
        Arr.reduce(NOTHING_READ, (before, call) =>
          mergeReads(before, {
            style: readsStyleNow(call.name, call.input),
            usecase: readsUsecaseNow(call.name, call.input),
          }),
        ),
      ),
    ),
    Option.getOrElse(() => NOTHING_READ),
  );

export const readsInTranscript = (text: string): Reads =>
  pipe(
    Str.split("\n")(text),
    Arr.filter(Str.includes('"tool_use"')),
    Arr.reduce(NOTHING_READ, (before, raw) => mergeReads(before, readsOfLine(raw))),
  );

/** @internal */
export const readTranscriptReads = Effect.fn("readTranscriptReads")(
  function* readTranscriptReads(transcript: string) {
    const fs = yield* FileSystem.FileSystem;
    const text = yield* fs.readFileString(transcript);
    return readsInTranscript(text);
  },
  Effect.orElseSucceed(() => NOTHING_READ),
);
