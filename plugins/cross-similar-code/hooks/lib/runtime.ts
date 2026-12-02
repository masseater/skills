import { Clock, Duration, Effect, FileSystem, Option, Path, Schema, Stream, pipe } from "effect";
import { ChildProcess } from "effect/process";
import type { ChildProcessSpawner } from "effect/process";

export const FALLOW_VERSION = "3.49.0";

export const CACHE_SEGMENTS = ["cross-similar-code"];

const LOCK_STALE_MINUTES = 30;
const LOCK_STALE = Duration.minutes(LOCK_STALE_MINUTES);
const READY = /^\s*Ready:\s*yes\s*$/mu;
const SUCCESS = 0;

const taggedError = Schema.TaggedError;

export class CommandFailed extends taggedError<CommandFailed, { readonly brand: unique symbol }>()(
  "CommandFailed",
  { command: Schema.String, code: Schema.Finite, output: Schema.String },
) {}

export const fallowDir = (root: string): string => `${root}/fallow-${FALLOW_VERSION}`;

export const fallowBin = (root: string): string => `${fallowDir(root)}/node_modules/.bin/fallow`;

export const isModelReady = (status: string): boolean => READY.test(status);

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
    Effect.map((status) => isModelReady(status)),
    Effect.orElseSucceed(() => false),
  );

const installFallow = Effect.fn("installFallow")(function* installFallow(root: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const dir = fallowDir(root);
  yield* fs.makeDirectory(dir, { recursive: true });
  yield* fs.writeFileString(path.join(dir, "package.json"), '{"private":true}\n');
  yield* succeeded("npm", [
    "install",
    "--prefix",
    dir,
    "--no-audit",
    "--no-fund",
    `fallow@${FALLOW_VERSION}`,
    `fallow-similar-code@${FALLOW_VERSION}`,
  ]);
});

const missing = <Failure, Needs>(
  present: Effect.Effect<boolean, Failure, Needs>,
): Effect.Effect<boolean, Failure, Needs> => present.pipe(Effect.map((found) => !found));

/** @internal */
export const ensureRuntime = Effect.fn("ensureRuntime")(function* ensureRuntime(root: string) {
  const fs = yield* FileSystem.FileSystem;
  const bin = fallowBin(root);
  yield* Effect.when(installFallow(root), missing(fs.exists(bin)));
  yield* Effect.when(
    succeeded(bin, ["similar-code", "setup", "--local", "--yes"]),
    missing(modelReady(bin)),
  );
  return bin;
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
