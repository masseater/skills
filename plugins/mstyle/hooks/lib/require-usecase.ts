import { posix } from "node:path";

import { Array as Arr, Option, Schema, String as Str, pipe } from "effect";

import { allSimpleCommands } from "./shell-commands.ts";
import { STYLE_SKILL } from "./style-skill.ts";

/** @hime5 mstyle.hooks.lib.require-usecase.usecase-reason */
export const USECASE_REASON = `作業に合う ${STYLE_SKILL} の usecases を読むこと。`;

/** @hime5 mstyle.hooks.lib.require-usecase.changes */
const CHANGES = new Set(["Edit", "MultiEdit", "Write", "NotebookEdit"]);

/** @hime5 mstyle.hooks.lib.require-usecase.usecase-prefix */
const USECASE_SEGMENTS: readonly string[] = ["skills", STYLE_SKILL, "usecases"];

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

const isUsecasePath = (filePath: string): boolean => {
  const parts = pipe(
    filePath,
    Str.replaceAll("\\", "/"),
    Str.split("/"),
    Arr.filter(Str.isNonEmpty),
  );
  for (let index = 0; index + USECASE_SEGMENTS.length < parts.length; index += 1) {
    if (
      parts[index] === USECASE_SEGMENTS[0] &&
      parts[index + 1] === USECASE_SEGMENTS[1] &&
      parts[index + 2] === USECASE_SEGMENTS[2]
    ) {
      const file = parts[index + 3];
      if (file !== undefined && posix.extname(file) === ".md" && file.length > ".md".length) {
        return true;
      }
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
