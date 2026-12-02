import { readHookInput, runHook } from "@r_masseater/masseater-utils/plugin-kit";
import { Console, Effect, Option, Record as Rec } from "effect";

import { settingsIn } from "./lib/config.ts";
import { DisplayInput, emit, isActive, openStore } from "./lib/hook.ts";
import { renderLines, splitLines } from "./lib/render.ts";
import type { MessageState } from "./lib/schema.ts";
import type { Store } from "./lib/store.ts";
import { batchTranslator } from "./lib/translator.ts";
import { readMessage, writeMessage } from "./lib/store.ts";

type Input = typeof DisplayInput.Type;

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

runHook("plamo-ja")(
  Effect.gen(function* translateDisplay() {
    const input = yield* readHookInput(DisplayInput);
    const store = yield* openStore(Option.none());
    if (!(yield* isActive(store, input.session_id))) {
      return;
    }
    const state = yield* readMessage(store, input.message_id);
    const shown = yield* Option.match(Rec.get(state.done, String(input.index)), {
      onNone: () => translated(store, input, state),
      onSome: Effect.succeed,
    });
    yield* emit({ hookEventName: "MessageDisplay", displayContent: shown });
  }),
);
