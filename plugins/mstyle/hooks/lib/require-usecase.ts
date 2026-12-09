import { Option, Schema } from "effect";

import { STYLE_SKILL } from "./style-skill.ts";

/** @hime5 mstyle.hooks.lib.require-usecase.usecase-reason */
export const USECASE_REASON = `作業に合う ${STYLE_SKILL} の usecases を読むこと。`;

/** @hime5 mstyle.hooks.lib.require-usecase.usecase-path */
const USECASE_PATH = new RegExp(`(?:^|/)skills/${STYLE_SKILL}/usecases/[\\w-]+\\.md`, "u");

/** @hime5 mstyle.hooks.lib.require-usecase.changes */
const CHANGES = new Set(["Edit", "MultiEdit", "Write", "NotebookEdit"]);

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

const readsUsecase = (block: unknown): boolean =>
  Option.exists(decodeRead(block), (call) => USECASE_PATH.test(call.input.file_path)) ||
  Option.exists(decodeBash(block), (call) => USECASE_PATH.test(call.input.command));

export const readsUsecaseNow = (toolName: string, toolInput: unknown): boolean =>
  readsUsecase({ type: "tool_use", name: toolName, input: toolInput });

export const usecaseRequirement = (toolName: string, read: boolean): Option.Option<string> =>
  Option.liftPredicate(USECASE_REASON, () => CHANGES.has(toolName) && !read);
