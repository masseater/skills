import { defineHook, runHookWithServices } from "@r_masseater/agent-effect-plugins";
import type { HookInput } from "@r_masseater/agent-effect-plugins";
import { Console, Effect, Option, Record as Rec } from "effect";
import { Digest } from "effect/crypto";

import { settingsIn } from "./lib/config.ts";
import { isActive, openStore } from "./lib/hook.ts";
import { readMessage, writeMessage } from "./lib/messages.ts";
import { renderLines, splitLines } from "./lib/render.ts";
import type { MessageState } from "./lib/schema.ts";
import type { Store } from "./lib/store.ts";
import { batchTranslator } from "./lib/translator.ts";

type Input = HookInput<"MessageDisplay">;

const translated = Effect.fn("translated")(function* translated(
  store: Store,
  input: Input,
  state: MessageState,
) {
  const settings = yield* settingsIn(store.dataDir);
  const batch = batchTranslator({ store, sessionId: input.session_id, settings }, (failure) =>
    Console.error(
      `plamo-ja: translation failed; showing the original text: ${String(failure.cause)}`,
    ),
  );
  const rendered = yield* renderLines(splitLines(input.delta), state.fence, batch);
  yield* writeMessage(store, input.message_id, {
    fence: rendered.fence,
    done: { ...state.done, [String(input.index)]: rendered.text },
  });
  return rendered.text;
});

/** @internal */
export const translateDisplay = defineHook({
  entry: import.meta.url,
  on: { MessageDisplay: {} },
  timeout: 150,
  run: (input) =>
    Effect.gen(function* displaying() {
      const store = yield* openStore(Option.none());
      if (!(yield* isActive(store, input.session_id))) {
        return {};
      }
      const state = yield* readMessage(store, input.message_id);
      const shown = yield* Option.match(Rec.get(state.done, String(input.index)), {
        onNone: () => translated(store, input, state),
        onSome: Effect.succeed,
      });
      return { hookSpecificOutput: { hookEventName: "MessageDisplay", displayContent: shown } };
    }),
});

if (import.meta.main) {
  runHookWithServices(translateDisplay, {
    serviceName: "plamo-ja",
    services: Digest.layerWebCrypto,
  });
}
