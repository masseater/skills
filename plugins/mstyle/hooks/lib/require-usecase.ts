import { Array as Arr, Option, Schema, String as Str, pipe } from "effect";

import { allSimpleCommands } from "./shell-commands.ts";
import { STYLE_SKILL } from "./style-skill.ts";

/** @hime5 mstyle.hooks.lib.require-usecase.usecase-reason */
export const USECASE_REASON = `作業に合う ${STYLE_SKILL} の usecases を読むこと。`;

/** @hime5 mstyle.hooks.lib.require-usecase.changes */
const CHANGES = new Set(["Edit", "MultiEdit", "Write", "NotebookEdit"]);

/** @hime5 mstyle.hooks.lib.require-usecase.usecase-prefix */
const USECASE_SEGMENTS: readonly string[] = ["skills", STYLE_SKILL, "usecases"];

/** @hime5 mstyle.hooks.lib.require-usecase.step */
const STEP = 1;
/** @hime5 mstyle.hooks.lib.require-usecase.markdown-extension */
const MARKDOWN_EXTENSION = ".md";

/** @hime5 mstyle.hooks.lib.require-usecase.read-call */
const ReadCall = Schema.Struct({
  type: Schema.Literal("tool_use"),
  name: Schema.Literal("Read"),
  input: Schema.Struct({ file_path: Schema.String }),
});

/** @hime5 mstyle.hooks.lib.require-usecase.bash-call */
const BashCall = Schema.Struct({
  type: Schema.Literal("tool_use"),
  name: Schema.Literal("Bash"),
  input: Schema.Struct({ command: Schema.String }),
});

const decodeRead = Schema.decodeUnknownOption(ReadCall);
const decodeBash = Schema.decodeUnknownOption(BashCall);

const isMarkdownFile = (file: string): boolean =>
  Str.endsWith(MARKDOWN_EXTENSION)(file) && file.length > MARKDOWN_EXTENSION.length;

const matchesUsecaseAt = (parts: readonly string[], index: number): boolean =>
  pipe(
    USECASE_SEGMENTS,
    Arr.every((segment, offset) =>
      Option.exists(Arr.get(parts, index + offset), (part) => part === segment),
    ),
  ) && Option.exists(Arr.get(parts, index + USECASE_SEGMENTS.length), isMarkdownFile);

const isUsecasePath = (filePath: string): boolean => {
  const parts = pipe(
    filePath,
    Str.replaceAll("\\", "/"),
    Str.split("/"),
    Arr.filter(Str.isNonEmpty),
  );
  for (let index = 0; index + USECASE_SEGMENTS.length < parts.length; index += STEP) {
    if (matchesUsecaseAt(parts, index)) {
      return true;
    }
  }
  return false;
};

const bashReadsUsecase = (command: string): boolean =>
  pipe(
    allSimpleCommands(command),
    Arr.flatMap((simple) => [...simple.words, ...simple.redirectTargets]),
    Arr.some(isUsecasePath),
  );

const readsUsecase = (block: unknown): boolean =>
  Option.exists(decodeRead(block), (call) => isUsecasePath(call.input.file_path)) ||
  Option.exists(decodeBash(block), (call) => bashReadsUsecase(call.input.command));

export const readsUsecaseNow = (toolName: string, toolInput: unknown): boolean =>
  readsUsecase({ type: "tool_use", name: toolName, input: toolInput });

export const usecaseRequirement = (toolName: string, read: boolean): Option.Option<string> =>
  Option.liftPredicate(USECASE_REASON, () => CHANGES.has(toolName) && !read);
