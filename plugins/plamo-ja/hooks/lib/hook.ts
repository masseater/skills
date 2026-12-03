import { Effect, Option, Record as Rec } from "effect";

import { autoOn, dataDirOf } from "./config.ts";
import { isOn } from "./store.ts";
import type { Store } from "./store.ts";
import { TRANSLATED_FIELDS } from "./tool-input.ts";

/** The part of a tool event's input that plamo-ja reads. */
export type ToolUse = Readonly<{ session_id: string; tool_name: string; tool_input: unknown }>;

/** @internal */
export const openStore = Effect.fn("openStore")(function* openStore(
  explicit: Option.Option<string>,
) {
  const dataDir = yield* dataDirOf(explicit);
  return { dataDir } satisfies Store;
});

/** @internal */
export const isActive = Effect.fn("isActive")(function* isActive(store: Store, sessionId: string) {
  const defaultOn = yield* autoOn;
  return yield* isOn(store, sessionId, defaultOn);
});

export interface ToolCall {
  readonly input: ToolUse;
  readonly paths: readonly string[];
  readonly store: Store;
}

/** @internal */
export const toolCall = Effect.fn("toolCall")(function* toolCall(input: ToolUse) {
  const paths = Rec.get(TRANSLATED_FIELDS, input.tool_name);
  if (Option.isNone(paths)) {
    return Option.none<ToolCall>();
  }
  const store = yield* openStore(Option.none());
  return Option.some<ToolCall>({ input, paths: paths.value, store });
});
