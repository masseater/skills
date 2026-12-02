import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { MISSING } from "./principles-present.ts";
import { STYLE_SKILL } from "./style-check.ts";

export const ENTRY_SKILL_FILE = join(import.meta.dirname, "..", "..", "skills", STYLE_SKILL, "SKILL.md");

type StartOutput = {
  systemMessage?: string;
  hookSpecificOutput: { hookEventName: "SessionStart"; additionalContext: string };
};

export type Entry = { context: string; sha: string };

export const INSTRUCTION = `作業を始める前に、Skill ツールで \`${STYLE_SKILL}\` スキルを読むこと。読むまで、他のツールの呼び出しはすべて止められる。`;

export function readEntry(file: string = ENTRY_SKILL_FILE): Entry {
  const skill = readFileSync(file, "utf8");
  return { context: INSTRUCTION, sha: createHash("sha256").update(skill).digest("hex").slice(0, 12) };
}

export function startOutput(principles: boolean, entry: Entry): StartOutput {
  if (!principles) {
    return {
      systemMessage: MISSING,
      hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: MISSING },
    };
  }
  return {
    hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: entry.context },
  };
}
