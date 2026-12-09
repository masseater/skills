import { blockHook, defineHook } from "@r_masseater/agent-effect-plugins";
import type { CommonOutput, Hook, HookInput } from "@r_masseater/agent-effect-plugins";
import { Effect, Option, Schema } from "effect";
import type { Config, FileSystem, Path } from "effect";
import type { ChildProcessSpawner } from "effect/process";

import { hasApiKey, jevOf } from "./jev.ts";
import type { Jev } from "./jev.ts";
import { stringOf } from "./transcript-entry.ts";
import type { Fields } from "./transcript-entry.ts";

/** @hime5 cc-jev-teacher.hooks-lib-hook.timeout */
const TIMEOUT = 60;

/** @hime5 cc-jev-teacher.hooks-lib-hook.tool-use */
export type ToolUse = HookInput<"PreToolUse"> | HookInput<"PostToolUse">;

/** @hime5 cc-jev-teacher.hooks-lib-hook.stop-use */
export type StopUse = HookInput<"Stop">;

export interface Teaching<Input> {
  readonly input: Input;
  readonly jev: Jev;
}

/**
 * @hime5 cc-jev-teacher.hooks-lib-hook.services
 * @internal
 */
export type Services = FileSystem.FileSystem | Path.Path | ChildProcessSpawner.ChildProcessSpawner;

/** @internal */
export type Teach<Input, Failure> = (
  teaching: Teaching<Input>,
) => Effect.Effect<Option.Option<string>, Failure, Services>;

/** @internal */
export type Blocked = Effect.Error<ReturnType<typeof blockHook>>;

const asFields = Schema.decodeUnknownOption(Schema.Record(Schema.String, Schema.Unknown));

export const toolFields = (input: ToolUse): Fields =>
  Option.getOrElse(asFields(input.tool_input), (): Fields => ({}));

export const toolField = (input: ToolUse, key: string): string => stringOf(toolFields(input), key);

const taught = <Input extends Readonly<{ session_id: string }>, Failure>(
  hook: string,
  input: Input,
  run: Teach<Input, Failure>,
): Effect.Effect<CommonOutput, Failure | Blocked | Config.ConfigError, Services> =>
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

/**
 * @hime5 cc-jev-teacher.hooks-lib-hook.where
 * @internal
 */
export type Where = Readonly<{ entry: string; matcher: string }>;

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
): Hook<{ Stop: { timeout: number } }, Failure | Blocked | Config.ConfigError, Services> =>
  defineHook({
    entry,
    on: { Stop: { timeout: TIMEOUT } },
    run: (input) => taught(hook, input, run),
  });
