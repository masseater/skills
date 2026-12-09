import { Duration, Effect, FileSystem, Path, Schema } from "effect";
import { ChildProcess } from "effect/process";

/** @hime5 cogload.related-skills.lib.indexer.fresh-minutes */
const FRESH_MINUTES = 15;
/** @hime5 cogload.related-skills.lib.indexer.fresh */
const FRESH = Duration.minutes(FRESH_MINUTES);

const lockOf = Effect.fn("lockOf")(function* lockOf(directory: string) {
  const path = yield* Path.Path;
  return path.join(directory, "related-skills", "index.lock");
});

const decodeStarted = Schema.decodeUnknownEffect(Schema.FiniteFromString);

/** @internal */
export const isIndexing = Effect.fn("isIndexing")(function* isIndexing(
  directory: string,
  now: number,
) {
  const fs = yield* FileSystem.FileSystem;
  const lock = yield* lockOf(directory);
  return yield* fs.readFileString(lock).pipe(
    Effect.flatMap(decodeStarted),
    Effect.map((started) => Number.isFinite(started) && now - started < Duration.toMillis(FRESH)),
    Effect.orElseSucceed(() => false),
  );
});

/** @internal */
export const takeLock = Effect.fn("takeLock")(function* takeLock(directory: string, now: number) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  if (yield* isIndexing(directory, now)) {
    return false;
  }
  const lock = yield* lockOf(directory);
  yield* fs.makeDirectory(path.dirname(lock), { recursive: true });
  yield* fs.writeFileString(lock, String(now));
  return true;
});

/** @internal */
export const releaseLock = Effect.fn("releaseLock")(function* releaseLock(directory: string) {
  const fs = yield* FileSystem.FileSystem;
  const lock = yield* lockOf(directory);
  yield* fs.remove(lock, { force: true });
});

/** @internal */
export const startIndexing = Effect.fn("startIndexing")(function* startIndexing(
  directory: string,
  cwd: string,
  now: number,
) {
  const path = yield* Path.Path;
  if (yield* isIndexing(directory, now)) {
    return;
  }
  const script = path.join(import.meta.dirname, "..", "index-skills.ts");
  const child = yield* ChildProcess.make(process.execPath, [script, cwd], {
    detached: true,
    stdin: "ignore",
    stdout: "ignore",
    stderr: "ignore",
    extendEnv: true,
    env: { CLAUDE_PLUGIN_DATA: directory },
  });
  yield* Effect.asVoid(child.unref);
}, Effect.scoped);
