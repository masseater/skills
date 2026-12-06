import { Option, Schema, String as Str } from "effect";

import { STYLE_SKILL } from "./style-skill.ts";

export const STYLE_REASON = `${STYLE_SKILL} スキルを読むこと。`;

const SKILL_TOOL = "Skill";

const REPLY_TOOLS = "mcp__hearthbot__";

const STYLE_NAME = new RegExp(`^(?:[\\w-]+:)?${STYLE_SKILL}$`, "u");

const SkillCall = Schema.Struct({
  name: Schema.Literal(SKILL_TOOL),
  input: Schema.Struct({ skill: Schema.String }),
});

const decodeCall = Schema.decodeUnknownOption(SkillCall);

export const readsStyleNow = (toolName: string, toolInput: unknown): boolean =>
  Option.exists(decodeCall({ name: toolName, input: toolInput }), (call) =>
    STYLE_NAME.test(call.input.skill),
  );

const passesUnread = (toolName: string): boolean =>
  toolName === SKILL_TOOL || Str.startsWith(REPLY_TOOLS)(toolName);

export const styleRequirement = (toolName: string, read: boolean): Option.Option<string> =>
  Option.liftPredicate(STYLE_REASON, () => !passesUnread(toolName) && !read);
