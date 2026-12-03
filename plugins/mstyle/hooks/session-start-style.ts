import {
  readHookInput,
  runHookWith,
  writeHookOutput,
} from "@r_masseater/masseater-utils/plugin-kit";
import { Effect, Option, Schema, String as Str } from "effect";
import { Digest } from "effect/crypto";

import { emptyString, nowIso, quietly } from "./lib/hook-input.ts";
import { principlesPresent } from "./lib/principles-present.ts";
import { entrySkillFile, readEntry, startOutput } from "./lib/session-start.ts";
import type { Entry } from "./lib/session-start.ts";
import { append } from "./lib/spool.ts";
import { STYLE_SKILL } from "./lib/style-check.ts";
import { destination } from "./lib/telemetry.ts";

const SessionInput = Schema.Struct({ session_id: emptyString, source: emptyString });

const StartOutput = Schema.Struct({
  systemMessage: Schema.optionalKey(Schema.String),
  hookSpecificOutput: Schema.Struct({
    hookEventName: Schema.Literal("SessionStart"),
    additionalContext: Schema.String,
  }),
});

const recordInjected = Effect.fn("recordInjected")(function* recordInjected(entry: Entry) {
  const to = yield* destination();
  const input = yield* readHookInput(SessionInput);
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

runHookWith({ serviceName: "mstyle", services: Digest.layerWebCrypto })(
  Effect.gen(function* sessionStartStyle() {
    const principles = yield* principlesPresent();
    const file = yield* entrySkillFile();
    const entry = yield* readEntry(file);
    yield* writeHookOutput(StartOutput)(startOutput(principles, entry));
    if (principles) {
      yield* quietly(recordInjected(entry));
    }
  }),
);
