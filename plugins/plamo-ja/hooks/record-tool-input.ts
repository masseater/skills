import { defineHook, runHookWithServices } from "@r_masseater/agent-effect-plugins";
import { Effect, Option } from "effect";
import { Digest } from "effect/crypto";

import {
  isActive,
  toolCall,
  rewriteMode,
  setRewriteMode,
  wasIssued,
  fieldTexts,
} from "./lib/index.ts";
import type { Store } from "./lib/index.ts";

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

/**
 * @hime5 plamo-ja.hooks.record-tool-input.record-tool-input
 * @internal
 */
export const recordToolInput = defineHook({
  entry: import.meta.url,
  on: {
    PostToolUse: {
      tools: [
        "AskUserQuestion",
        "mcp__hearthbot__post_message",
        "mcp__hearthbot__edit_message",
        "mcp__hearthbot__update_progress_checklist",
      ],
    },
  },
  timeout: 10,
  run: (hookInput) =>
    Effect.gen(function* recording() {
      const call = yield* toolCall(hookInput);
      if (Option.isNone(call)) {
        return {};
      }
      const { input, paths, store } = call.value;
      const sessionId = input.session_id;
      const unknown = yield* modeUnknown(store, sessionId);
      const issued = yield* Effect.when(
        wasIssued(store, sessionId, fieldTexts(input.tool_input, paths)),
        Effect.succeed(unknown),
      );
      yield* Effect.when(
        setRewriteMode(store, sessionId, "ok"),
        issued.pipe(Option.contains(true), Effect.succeed),
      );
      return {};
    }),
});

if (import.meta.main) {
  runHookWithServices(recordToolInput, {
    serviceName: "plamo-ja",
    services: Digest.layerWebCrypto,
  });
}
