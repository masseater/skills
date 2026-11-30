import { STYLE_SKILL } from "./style-check.ts";

export const START_CONTEXT = `作業に取り掛かる前に、スキル \`${STYLE_SKILL}\` を読むこと。`;

export function startOutput(): {
  hookSpecificOutput: { hookEventName: "SessionStart"; additionalContext: string };
} {
  return {
    hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: START_CONTEXT },
  };
}
