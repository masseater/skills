import { readHookInput, writeHookOutput } from "@r_masseater/masseater-utils/plugin-kit";
import { Effect, Option, Record as Rec, Schema } from "effect";
import type { Stdio } from "effect";

import { autoOn, dataDirOf } from "./config.ts";
import { isOn } from "./store.ts";
import type { Store } from "./store.ts";
import { TRANSLATED_FIELDS } from "./tool-input.ts";

const FIRST = 0;

const text = Schema.String.pipe(Schema.withDecodingDefaultKey(Effect.succeed("")));

const firstIndex = Schema.Finite.pipe(Schema.withDecodingDefaultKey(Effect.succeed(FIRST)));

export const SessionInput = Schema.Struct({ session_id: text });

export const DisplayInput = Schema.Struct({
  session_id: text,
  message_id: text,
  delta: text,
  index: firstIndex,
});

export const ToolInput = Schema.Struct({
  session_id: text,
  tool_name: text,
  tool_input: Schema.Unknown,
});

const HookOutput = Schema.Struct({
  hookSpecificOutput: Schema.Record(Schema.String, Schema.Unknown),
});

const writeOutput = writeHookOutput(HookOutput);

/** @internal */
export const emit = (
  output: Readonly<Record<string, unknown>>,
): Effect.Effect<void, never, Stdio.Stdio> => writeOutput({ hookSpecificOutput: output });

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
  readonly input: typeof ToolInput.Type;
  readonly paths: readonly string[];
  readonly store: Store;
}

/** @internal */
export const toolCall = Effect.fn("toolCall")(function* toolCall() {
  const input = yield* readHookInput(ToolInput);
  const paths = Rec.get(TRANSLATED_FIELDS, input.tool_name);
  if (Option.isNone(paths)) {
    return Option.none<ToolCall>();
  }
  const store = yield* openStore(Option.none());
  return Option.some<ToolCall>({ input, paths: paths.value, store });
});
