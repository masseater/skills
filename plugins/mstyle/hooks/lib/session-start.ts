import { Effect, FileSystem, Path, String as Str } from "effect";
import { Digest } from "effect/crypto";

import { MISSING } from "./principles-present.ts";
import { STYLE_SKILL } from "./style-skill.ts";

/** @hime5 mstyle.hooks.lib.session-start.sha-length */
const SHA_LENGTH = 12;

/** @hime5 mstyle.hooks.lib.session-start.instruction */
export const INSTRUCTION = `${STYLE_SKILL} スキルを読むこと。`;

/** @hime5 mstyle.hooks.lib.session-start.entry */
export interface Entry {
  readonly context: string;
  readonly sha: string;
}

/** @hime5 mstyle.hooks.lib.session-start.start-output */
export interface StartOutput {
  readonly systemMessage?: string;
  readonly hookSpecificOutput: {
    readonly hookEventName: "SessionStart";
    readonly additionalContext: string;
  };
}

/** @internal */
export const entrySkillFile = Effect.fn("entrySkillFile")(function* entrySkillFile() {
  const path = yield* Path.Path;
  return path.join(import.meta.dirname, "..", "..", "skills", STYLE_SKILL, "SKILL.md");
});

/** @internal */
export const readEntry = Effect.fn("readEntry")(function* readEntry(file: string) {
  const fs = yield* FileSystem.FileSystem;
  const digest = yield* Digest.Digest;
  const skill = yield* fs.readFile(file);
  const hex = yield* digest.digestHex(Digest.sha256, skill);
  return { context: INSTRUCTION, sha: Str.takeLeft(hex, SHA_LENGTH) } satisfies Entry;
});

export const startOutput = (principles: boolean, entry: Entry): StartOutput => {
  if (!principles) {
    return {
      systemMessage: MISSING,
      hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: MISSING },
    };
  }
  return {
    hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: entry.context },
  };
};
