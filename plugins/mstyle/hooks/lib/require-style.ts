import { Option, Schema, String as Str } from "effect";

import { STYLE_SKILL } from "./style-skill.ts";

/** @hime5 mstyle.hooks.lib.require-style.style-reason */
export const STYLE_REASON = `${STYLE_SKILL} スキルを読むこと。`;

/** @hime5 mstyle.hooks.lib.require-style.skill-tool */
const SKILL_TOOL = "Skill";

/** @hime5 mstyle.hooks.lib.require-style.reply-tools */
const REPLY_TOOLS = "mcp__hearthbot__";

/** @hime5 mstyle.hooks.lib.require-style.qualified-suffix */
const QUALIFIED_SUFFIX = `:${STYLE_SKILL}`;

/** @hime5 mstyle.hooks.lib.require-style.skill-call */
const SkillCall = Schema.Struct({
  name: Schema.Literal(SKILL_TOOL),
  input: Schema.Struct({ skill: Schema.String }),
});

const decodeCall = Schema.decodeUnknownOption(SkillCall);

/** @hime5 mstyle.hooks.lib.require-style.start-index */
const START_INDEX = 0;

const isStyleSkill = (skill: string): boolean => {
  if (skill === STYLE_SKILL) {
    return true;
  }
  if (!Str.endsWith(QUALIFIED_SUFFIX)(skill)) {
    return false;
  }
  const namespace = Str.slice(START_INDEX, -QUALIFIED_SUFFIX.length)(skill);
  return (
    Str.isNonEmpty(namespace) && !Str.includes(":")(namespace) && !Str.includes(" ")(namespace)
  );
};

export const readsStyleNow = (toolName: string, toolInput: unknown): boolean =>
  Option.exists(decodeCall({ name: toolName, input: toolInput }), (call) =>
    isStyleSkill(call.input.skill),
  );

const passesUnread = (toolName: string): boolean =>
  toolName === SKILL_TOOL || Str.startsWith(REPLY_TOOLS)(toolName);

export const styleRequirement = (toolName: string, read: boolean): Option.Option<string> =>
  Option.liftPredicate(STYLE_REASON, () => !passesUnread(toolName) && !read);
