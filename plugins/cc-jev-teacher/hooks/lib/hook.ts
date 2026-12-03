import { blockHook, defineHook } from "@r_masseater/cc-effect-hooks";
import type { Hook, HookInput } from "@r_masseater/cc-effect-hooks";
import { Effect, Option, Schema } from "effect";
import type { Config, FileSystem, Path } from "effect";
import type { ChildProcessSpawner } from "effect/process";

import { hasApiKey, jevOf } from "./jev.ts";
import type { Jev } from "./jev.ts";
import type { Fields } from "./transcript-entry.ts";

const TIMEOUT = 60;

/** A tool call that a teacher reads. */
export type ToolUse = HookInput<"PreToolUse"> | HookInput<"PostToolUse">;

/** The end of a turn that a teacher reads. */
export type StopUse = HookInput<"Stop">;

export interface Teaching<Input> {
  readonly input: Input;
  readonly jev: Jev;
}

/** @internal */
export type Services = FileSystem.FileSystem | Path.Path | ChildProcessSpawner.ChildProcessSpawner;

type Teach<Input, Failure> = (
  teaching: Teaching<Input>,
) => Effect.Effect<Option.Option<string>, Failure, Services>;

type Blocked = Effect.Error<ReturnType<typeof blockHook>>;

const asFields = Schema.decodeUnknownOption(Schema.Record(Schema.String, Schema.Unknown));

export const toolFields = (input: ToolUse): Fields =>
  Option.getOrElse(asFields(input.tool_input), (): Fields => ({}));

const taught = <Input extends Readonly<{ session_id: string }>, Failure>(
  hook: string,
  input: Input,
  run: Teach<Input, Failure>,
): Effect.Effect<
  Readonly<Record<never, never>>,
  Failure | Blocked | Config.ConfigError,
  Services
> =>
  Effect.gen(function* teacher() {
    const ready = yield* hasApiKey(hook);
    if (!ready) {
      return {};
    }
    const jev = yield* jevOf(hook, input.session_id);
    const blocked = yield* run({ input, jev });
    yield* Option.match(blocked, { onNone: () => Effect.void, onSome: blockHook });
    return {};
  });

type Where = Readonly<{ entry: string; matcher: string }>;

/** @internal */
export const preToolTeacher = <Failure>(
  hook: string,
  { entry, matcher }: Where,
  run: Teach<HookInput<"PreToolUse">, Failure>,
): Hook<{ PreToolUse: { matcher: string } }, Failure | Blocked | Config.ConfigError, Services> =>
  defineHook({
    entry,
    on: { PreToolUse: { matcher } },
    timeout: TIMEOUT,
    run: (input) => taught(hook, input, run),
  });

/** @internal */
export const postToolTeacher = <Failure>(
  hook: string,
  { entry, matcher }: Where,
  run: Teach<HookInput<"PostToolUse">, Failure>,
): Hook<{ PostToolUse: { matcher: string } }, Failure | Blocked | Config.ConfigError, Services> =>
  defineHook({
    entry,
    on: { PostToolUse: { matcher } },
    timeout: TIMEOUT,
    run: (input) => taught(hook, input, run),
  });

/** @internal */
export const stopTeacher = <Failure>(
  hook: string,
  entry: string,
  run: Teach<StopUse, Failure>,
): Hook<{ Stop: {} }, Failure | Blocked | Config.ConfigError, Services> =>
  defineHook({
    entry,
    on: { Stop: {} },
    timeout: TIMEOUT,
    run: (input) => taught(hook, input, run),
  });
