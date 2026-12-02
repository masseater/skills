import { MISSING } from "./principles-present.ts";
import { STYLE_SKILL } from "./style-check.ts";

export const START_CONTEXT = `作業を開始する前に、スキル \`${STYLE_SKILL}\` を読んでおくこと。`;

type StartOutput = {
  systemMessage?: string;
  hookSpecificOutput: { hookEventName: "SessionStart"; additionalContext: string };
};

export function startOutput(principles: boolean): StartOutput {
  if (!principles) {
    return {
      systemMessage: MISSING,
      hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: MISSING },
    };
  }
  return {
    hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: START_CONTEXT },
  };
}
