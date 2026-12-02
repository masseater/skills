import { readHookInput, runHookWith } from "@r_masseater/masseater-utils/plugin-kit";
import { Effect, Option, Record as Rec } from "effect";
import { Digest } from "effect/crypto";

import { ToolInput, isActive, openStore } from "./lib/hook.ts";
import { rewriteMode, setRewriteMode, wasIssued } from "./lib/store.ts";
import { TRANSLATED_FIELDS, fieldTexts } from "./lib/tool-input.ts";

runHookWith({ serviceName: "plamo-ja", services: Digest.layerWebCrypto })(
  Effect.gen(function* recordToolInput() {
    const input = yield* readHookInput(ToolInput);
    const paths = Rec.get(TRANSLATED_FIELDS, input.tool_name);
    if (Option.isNone(paths)) {
      return;
    }
    const store = yield* openStore(Option.none());
    const sessionId = input.session_id;
    const unknown =
      (yield* isActive(store, sessionId)) && (yield* rewriteMode(store, sessionId)) === "unknown";
    if (
      unknown &&
      (yield* wasIssued(store, sessionId, fieldTexts(input.tool_input, paths.value)))
    ) {
      yield* setRewriteMode(store, sessionId, "ok");
    }
  }),
);
