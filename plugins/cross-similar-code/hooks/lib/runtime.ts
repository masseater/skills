import { Clock, Duration, Effect, FileSystem, Option, Path, Schema, Stream, pipe } from "effect";
import { ChildProcess } from "effect/process";
import type { ChildProcessSpawner } from "effect/process";

/** @hime5 cross-similar-code.hooks-lib-runtime.cache-segments */
export const CACHE_SEGMENTS = ["cross-similar-code"];

/** @hime5 cross-similar-code.hooks-lib-runtime.lock-stale-minutes */
const LOCK_STALE_MINUTES = 30;
/** @hime5 cross-similar-code.hooks-lib-runtime.lock-stale */
const LOCK_STALE = Duration.minutes(LOCK_STALE_MINUTES);
/** @hime5 cross-similar-code.hooks-lib-runtime.model-ready */
export const MODEL_READY = /^\s*Ready:\s*yes\s*$/mu;
/** @hime5 cross-similar-code.hooks-lib-runtime.success */
const SUCCESS = 0;

const taggedError = Schema.TaggedError;

export class CommandFailed extends taggedError<CommandFailed, { readonly brand: unique symbol }>()(
  "CommandFailed",
  { command: Schema.String, code: Schema.Finite, output: Schema.String },
) {}

/** @hime5 cross-similar-code.hooks-lib-runtime.fallow-bin */
const FALLOW_BIN = `${import.meta.dirname}/../../node_modules/.bin/fallow`;

const outputOf = Effect.fn("outputOf")(function* outputOf(
  command: string,
  args: readonly string[],
) {
  const handle = yield* ChildProcess.make(command, args, { stdin: "ignore", extendEnv: true });
  const text = yield* handle.all.pipe(Stream.decodeText(), Stream.mkString);
  const exitCode = yield* handle.exitCode;
  return { code: Number(exitCode), text };
}, Effect.scoped);

const succeeded = Effect.fn("succeeded")(function* succeeded(
  command: string,
  args: readonly string[],
) {
  const { code, text } = yield* outputOf(command, args);
  if (code !== SUCCESS) {
    return yield* CommandFailed.make({ command, code, output: text });
  }
  return text;
});

const modelReady = (
  bin: string,
): Effect.Effect<boolean, never, ChildProcessSpawner.ChildProcessSpawner> =>
  succeeded(bin, ["similar-code", "status"]).pipe(
    Effect.map((status) => MODEL_READY.test(status)),
    Effect.orElseSucceed(() => false),
  );

const missing = <Failure, Needs>(
  present: Effect.Effect<boolean, Failure, Needs>,
): Effect.Effect<boolean, Failure, Needs> => present.pipe(Effect.map((found) => !found));

/** @internal */
export const ensureRuntime = Effect.fn("ensureRuntime")(function* ensureRuntime() {
  yield* Effect.when(
    succeeded(FALLOW_BIN, ["similar-code", "setup", "--local", "--yes"]),
    missing(modelReady(FALLOW_BIN)),
  );
  return FALLOW_BIN;
});

const isStale = Effect.fn("isStale")(function* isStale(lock: string) {
  const fs = yield* FileSystem.FileSystem;
  const now = yield* Clock.currentTimeMillis;
  const info = yield* fs.stat(lock).pipe(Effect.option);
  return pipe(
    info,
    Option.flatMap(({ mtime }) => mtime),
    Option.exists((mtime) => now - mtime.getTime() > Duration.toMillis(LOCK_STALE)),
  );
});

const acquireLock = Effect.fn("acquireLock")(function* acquireLock(root: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  yield* fs.makeDirectory(root, { recursive: true });
  const lock = path.join(root, "install.lock");
  yield* Effect.when(fs.remove(lock, { recursive: true }), isStale(lock));
  return yield* fs.makeDirectory(lock).pipe(
    Effect.as(Option.some(lock)),
    Effect.orElseSucceed(() => Option.none<string>()),
  );
});

const releaseLock = (
  held: Option.Option<string>,
): Effect.Effect<void, never, FileSystem.FileSystem> =>
  Option.match(held, {
    onNone: () => Effect.void,
    onSome: (lock) =>
      FileSystem.FileSystem.pipe(
        Effect.flatMap((fs) => fs.remove(lock, { recursive: true })),
        Effect.ignore,
      ),
  });

/** @internal */
export const withInstallLock = <Success, Failure, Needs>(
  root: string,
  work: Effect.Effect<Success, Failure, Needs>,
): Effect.Effect<
  Option.Option<Success>,
  Failure | Effect.Error<ReturnType<typeof acquireLock>>,
  Needs | FileSystem.FileSystem | Path.Path
> =>
  Effect.acquireUseRelease(
    acquireLock(root),
    (held) =>
      Option.match(held, {
        onNone: () => Effect.succeedNone,
        onSome: () => Effect.asSome(work),
      }),
    releaseLock,
  );
