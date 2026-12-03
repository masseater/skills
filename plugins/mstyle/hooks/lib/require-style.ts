import { Array as Arr, Option, Schema, String as Str, pipe } from "effect";

import { STYLE_SKILL } from "./style-check.ts";

export const STYLE_REASON = `${STYLE_SKILL} スキルを読むこと。`;

const SKILL_TOOL = "Skill";

const STYLE_NAME = new RegExp(`^(?:[\\w-]+:)?${STYLE_SKILL}$`, "u");

const SkillCall = Schema.Struct({
  type: Schema.Literal("tool_use"),
  name: Schema.Literal(SKILL_TOOL),
  input: Schema.Struct({ skill: Schema.String }),
});

const Content = Schema.Struct({ content: Schema.Array(Schema.Unknown) });
const TranscriptEntry = Schema.Struct({ message: Content }).pipe(Schema.fromJsonString);

const decodeCall = Schema.decodeUnknownOption(SkillCall);
const decodeEntry = Schema.decodeUnknownOption(TranscriptEntry);

const readsStyle = (block: unknown): boolean =>
  Option.exists(decodeCall(block), (call) => STYLE_NAME.test(call.input.skill));

export const lineHasBlock = (line: string, keep: (block: unknown) => boolean): boolean =>
  Option.exists(decodeEntry(line), (entry) =>
    pipe(
      entry.message.content,
      Arr.some((block) => keep(block)),
    ),
  );

const lineReadsStyle = (line: string): boolean =>
  Str.includes(`"${SKILL_TOOL}"`)(line) && lineHasBlock(line, readsStyle);

export const readsStyleNow = (toolName: string, toolInput: unknown): boolean =>
  readsStyle({ type: "tool_use", name: toolName, input: toolInput });

export const styleRead = (transcript: string): boolean =>
  pipe(transcript, Str.split("\n"), Arr.some(lineReadsStyle));

export const isSkillTool = (toolName: string): boolean => toolName === SKILL_TOOL;

export const styleRequirement = (toolName: string, read: boolean): Option.Option<string> =>
  Option.liftPredicate(STYLE_REASON, () => !isSkillTool(toolName) && !read);
