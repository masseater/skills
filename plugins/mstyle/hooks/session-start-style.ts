import { defineHook, runHookWithServices } from "@r_masseater/agent-effect-plugins";
import type { HookInput } from "@r_masseater/agent-effect-plugins";
import { Effect, Option, Path, Record as Rec } from "effect";
import { Digest } from "effect/crypto";

import {
  quietly,
  principlesPresent,
  entrySkillFile,
  readEntry,
  recordInjected,
  startOutput,
  STYLE_SKILL,
  keyOf,
  withInvokedSkills,
} from "./lib/index.ts";

/** @hime5 mstyle.hooks.session-start-style.input */
type Input = HookInput<"SessionStart">;

const calledBefore = Effect.fn("calledBefore")(function* calledBefore(input: Input, file: string) {
  if (input.source !== "compact") {
    return false;
  }
  const path = yield* Path.Path;
  const key = keyOf(path.dirname(file));
  const found = yield* withInvokedSkills(input.session_id, input.transcript_path, (state) =>
    Effect.succeed([Rec.has(state.skills, key), state] as const),
  );
  return Option.getOrElse(found, () => false);
});

/**
 * @hime5 mstyle.hooks.session-start-style.session-start-style
 * @internal
 */
export const sessionStartStyle = defineHook({
  entry: import.meta.url,
  on: { SessionStart: {} },
  timeout: 10,
  run: (input) =>
    Effect.gen(function* starting() {
      const principles = yield* principlesPresent();
      const file = yield* entrySkillFile();
      const entry = yield* readEntry(file);
      if (!principles) {
        return startOutput(principles, entry);
      }
      const called = yield* calledBefore(input, file).pipe(Effect.orElseSucceed(() => false));
      if (called) {
        return {};
      }
      yield* quietly(
        recordInjected(input.session_id, {
          name: STYLE_SKILL,
          sha: entry.sha,
          source: input.source,
        }),
      );
      return startOutput(principles, entry);
    }),
});

if (import.meta.main) {
  runHookWithServices(sessionStartStyle, {
    serviceName: "mstyle",
    services: Digest.layerWebCrypto,
  });
}
