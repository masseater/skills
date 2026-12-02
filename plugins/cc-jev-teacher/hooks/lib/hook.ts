import { blockHook, readHookInput, runHook } from "@r_masseater/masseater-utils/plugin-kit";
import { Effect, Option, Schema } from "effect";
import type { FileSystem, Path } from "effect";
import type { ChildProcessSpawner } from "effect/process";

import { hasApiKey, jevOf } from "./jev.ts";
import type { Jev } from "./jev.ts";
import type { Fields } from "./transcript-entry.ts";

export const ToolInput = Schema.Struct({
  session_id: Schema.String,
  transcript_path: Schema.String,
  tool_name: Schema.String,
  tool_input: Schema.Record(Schema.String, Schema.Unknown),
});

export const StopInput = Schema.Struct({
  session_id: Schema.String,
  transcript_path: Schema.String,
  last_assistant_message: Schema.optionalKey(Schema.String),
});

export interface Teaching<Input> {
  readonly input: Input;
  readonly jev: Jev;
}

/** @internal */
export type Services = FileSystem.FileSystem | Path.Path | ChildProcessSpawner.ChildProcessSpawner;

export const toolFields = (input: typeof ToolInput.Type): Fields => input.tool_input;

/** @internal */
export const teacherHook = <Input extends { readonly session_id: string }, Failure>(
  hook: string,
  schema: Schema.Codec<Input, unknown>,
  run: (teaching: Teaching<Input>) => Effect.Effect<Option.Option<string>, Failure, Services>,
): void => {
  runHook("cc-jev-teacher")(
    Effect.gen(function* teacher() {
      const ready = yield* hasApiKey(hook);
      if (!ready) {
        return;
      }
      const input = yield* readHookInput(schema);
      const jev = yield* jevOf(hook, input.session_id);
      const blocked = yield* run({ input, jev });
      yield* Option.match(blocked, { onNone: () => Effect.void, onSome: blockHook });
    }),
  );
};
