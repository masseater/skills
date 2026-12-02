import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { MISSING } from "./principles-present.ts";
import { STYLE_SKILL } from "./style-check.ts";

export const ENTRY_SKILL_FILE = join(
  import.meta.dirname,
  "..",
  "..",
  "skills",
  STYLE_SKILL,
  "SKILL.md",
);

interface StartOutput {
  systemMessage?: string;
  hookSpecificOutput: { hookEventName: "SessionStart"; additionalContext: string };
}

export interface Entry { context: string; sha: string }

const FRONTMATTER = /^---\n[\s\S]*?\n---\n+/u;
const RELATIVE_LINK = /\]\((?![a-z][a-z0-9+.-]*:|#|\/)([^)\s]+)\)/giu;

export function entryContext(skill: string, file: string): Entry {
  const base = dirname(file);
  const body = skill
    .replace(FRONTMATTER, "")
    .replaceAll(RELATIVE_LINK, (_, target: string) => `](${join(base, target)})`);
  const context = `スキル \`${STYLE_SKILL}\` の本文を読み込んだ。Skill ツールで読み直さなくてよい。リンク先は、指示のとおり必要になったときに読む。\n\n${body.trim()}\n`;
  return { context, sha: createHash("sha256").update(skill).digest("hex").slice(0, 12) };
}

export function readEntry(file: string = ENTRY_SKILL_FILE): Entry {
  return entryContext(readFileSync(file, "utf8"), file);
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
