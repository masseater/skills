import { readHookInput, runHookWith } from "@r_masseater/masseater-utils/plugin-kit";
import { Effect, Option, Record as Rec } from "effect";
import { Digest } from "effect/crypto";

import { ToolInput, isActive, openStore } from "./lib/hook.ts";
import { rewriteMode, setRewriteMode, wasIssued } from "./lib/store.ts";
import type { Store } from "./lib/store.ts";
import { TRANSLATED_FIELDS, fieldTexts } from "./lib/tool-input.ts";

const modeUnknown = Effect.fn("modeUnknown")(function* modeUnknown(
  store: Store,
  sessionId: string,
) {
  const active = yield* isActive(store, sessionId);
  if (!active) {
    return false;
  }
  const mode = yield* rewriteMode(store, sessionId);
  return mode === "unknown";
});

runHookWith({ serviceName: "plamo-ja", services: Digest.layerWebCrypto })(
  Effect.gen(function* recordToolInput() {
    const input = yield* readHookInput(ToolInput);
    const paths = Rec.get(TRANSLATED_FIELDS, input.tool_name);
    if (Option.isNone(paths)) {
      return;
    }
    const store = yield* openStore(Option.none());
    const sessionId = input.session_id;
    const unknown = yield* modeUnknown(store, sessionId);
    const issued = yield* Effect.when(
      wasIssued(store, sessionId, fieldTexts(input.tool_input, paths.value)),
      Effect.succeed(unknown),
    );
    yield* Effect.when(
      setRewriteMode(store, sessionId, "ok"),
      Effect.succeed(Option.contains(issued, true)),
    );
  }),
);
