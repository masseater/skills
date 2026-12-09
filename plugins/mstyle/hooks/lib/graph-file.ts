import { Clock, Duration, Effect, FileSystem, Option, Schedule, Schema } from "effect";

import { GraphSchema } from "./task-graph.ts";
import type { Graph } from "./task-graph.ts";

/** @hime5 mstyle.hooks.lib.graph-file.lock-attempts */
const LOCK_ATTEMPTS = 60;
/** @hime5 mstyle.hooks.lib.graph-file.lock-retry-ms */
const LOCK_RETRY_MS = 50;
/** @hime5 mstyle.hooks.lib.graph-file.lock-stale-ms */
const LOCK_STALE_MS = 10_000;

/** @hime5 mstyle.hooks.lib.graph-file.graph-json */
const GraphJson = Schema.fromJsonString(GraphSchema);
const decodeGraph = Schema.decodeUnknownEffect(GraphJson);
const encodeGraph = Schema.encodeEffect(GraphJson);

const taggedError = Schema.TaggedError;

class LockBusy extends taggedError<LockBusy, { readonly brand: unique symbol }>()("LockBusy", {
  reason: Schema.String,
}) {}

/** @internal */
export const readGraph = Effect.fn("readGraph")(function* readGraph(path: string) {
  const fs = yield* FileSystem.FileSystem;
  const text = yield* fs.readFileString(path);
  return yield* decodeGraph(text);
});

const writeGraph = Effect.fn("writeGraph")(function* writeGraph(path: string, graph: Graph) {
  const fs = yield* FileSystem.FileSystem;
  const text = yield* encodeGraph(graph);
  yield* fs.writeFileString(`${path}.tmp`, text);
  yield* fs.rename(`${path}.tmp`, path);
});

const isStale = Effect.fn("isStale")(function* isStale(lock: string) {
  const fs = yield* FileSystem.FileSystem;
  const info = yield* fs.stat(lock);
  const now = yield* Clock.currentTimeMillis;
  const modified = Option.match(info.mtime, {
    onNone: () => now,
    onSome: (date) => date.getTime(),
  });
  return now - modified > LOCK_STALE_MS;
});

const removeLock = (lock: string): Effect.Effect<void, never, FileSystem.FileSystem> =>
  Effect.gen(function* removed() {
    const fs = yield* FileSystem.FileSystem;
    yield* fs.remove(lock, { recursive: true }).pipe(Effect.ignore());
  });

const busy = Effect.fn("busy")(function* busy(lock: string) {
  const stale = yield* isStale(lock).pipe(Effect.orElseSucceed(() => false));
  if (stale) {
    yield* removeLock(lock);
  }
  return yield* LockBusy.make({ reason: lock });
});

const taken = Effect.fn("taken")(function* taken(lock: string) {
  const fs = yield* FileSystem.FileSystem;
  yield* fs.makeDirectory(lock).pipe(Effect.catch(() => busy(lock)));
});

/** @hime5 mstyle.hooks.lib.graph-file.retry-spacing */
const retrySpacing = Schedule.spaced(Duration.millis(LOCK_RETRY_MS));

const locked = (lock: string): Effect.Effect<void, LockBusy, FileSystem.FileSystem> =>
  taken(lock).pipe(Effect.retry({ schedule: retrySpacing, times: LOCK_ATTEMPTS }));

/** @internal */
export const updateGraph = Effect.fn("updateGraph")(function* updateGraph(
  path: string,
  change: (graph: Graph) => Option.Option<Graph>,
) {
  const lock = `${path}.lock`;
  const write = Effect.gen(function* written() {
    const graph = yield* readGraph(path);
    const next = change(graph);
    if (Option.isSome(next)) {
      yield* writeGraph(path, next.value);
    }
  });
  return yield* Effect.acquireUseRelease(
    locked(lock),
    () => write,
    () => removeLock(lock),
  ).pipe(
    Effect.as(true),
    Effect.orElseSucceed(() => false),
  );
});
