import { Array as Arr, Option, Schema, String as Str, pipe } from "effect";

import { STYLE_SKILL } from "./style-check.ts";

export const USECASE_REASON = `作業に合う ${STYLE_SKILL} の usecases を読むこと。`;

const USECASE_PATH = new RegExp(`(?:^|/)skills/${STYLE_SKILL}/usecases/[\\w-]+\\.md`, "u");

const CHANGES = new Set(["Edit", "MultiEdit", "Write", "NotebookEdit"]);

const ReadCall = Schema.Struct({
  type: Schema.Literal("tool_use"),
  name: Schema.Literal("Read"),
  input: Schema.Struct({ file_path: Schema.String }),
});

const BashCall = Schema.Struct({
  type: Schema.Literal("tool_use"),
  name: Schema.Literal("Bash"),
  input: Schema.Struct({ command: Schema.String }),
});

const Content = Schema.Struct({ content: Schema.Array(Schema.Unknown) });
const TranscriptEntry = Schema.Struct({ message: Content }).pipe(Schema.fromJsonString);

const decodeRead = Schema.decodeUnknownOption(ReadCall);
const decodeBash = Schema.decodeUnknownOption(BashCall);
const decodeEntry = Schema.decodeUnknownOption(TranscriptEntry);

const readsUsecase = (block: unknown): boolean =>
  Option.exists(decodeRead(block), (call) => USECASE_PATH.test(call.input.file_path)) ||
  Option.exists(decodeBash(block), (call) => USECASE_PATH.test(call.input.command));

const lineReadsUsecase = (line: string): boolean =>
  Str.includes("/usecases/")(line) &&
  Option.exists(decodeEntry(line), (entry) =>
    pipe(
      entry.message.content,
      Arr.some((block) => readsUsecase(block)),
    ),
  );

export const readsUsecaseNow = (toolName: string, toolInput: unknown): boolean =>
  readsUsecase({ type: "tool_use", name: toolName, input: toolInput });

export const usecaseRead = (transcript: string): boolean =>
  pipe(transcript, Str.split("\n"), Arr.some(lineReadsUsecase));

export const usecaseRequirement = (toolName: string, read: boolean): Option.Option<string> =>
  Option.liftPredicate(USECASE_REASON, () => CHANGES.has(toolName) && !read);
