import { defineHook, runHookWithServices } from "@r_masseater/agent-effect-plugins";
import type { HookInput } from "@r_masseater/agent-effect-plugins";
import { Effect, Option, String as Str } from "effect";
import { Digest } from "effect/crypto";

import {
  nowIso,
  quietly,
  principlesPresent,
  entrySkillFile,
  readEntry,
  startOutput,
  append,
  STYLE_SKILL,
  destination,
} from "./lib/index.ts";
import type { Entry } from "./lib/index.ts";

const recordInjected = Effect.fn("recordInjected")(function* recordInjected(
  input: HookInput<"SessionStart">,
  entry: Entry,
) {
  const to = yield* destination();
  if (Option.isNone(to) || Str.isEmpty(input.session_id)) {
    return;
  }
  const at = yield* nowIso;
  yield* append(input.session_id, {
    at,
    kind: "injected",
    name: STYLE_SKILL,
    sha: entry.sha,
    source: input.source,
  });
});

/** @internal */
export const sessionStartStyle = defineHook({
  entry: import.meta.url,
  on: { SessionStart: {} },
  timeout: 10,
  run: (input) =>
    Effect.gen(function* starting() {
      const principles = yield* principlesPresent();
      const file = yield* entrySkillFile();
      const entry = yield* readEntry(file);
      if (principles) {
        yield* quietly(recordInjected(input, entry));
      }
      return startOutput(principles, entry);
    }),
});

if (import.meta.main) {
  runHookWithServices(sessionStartStyle, {
    serviceName: "mstyle",
    services: Digest.layerWebCrypto,
  });
}
