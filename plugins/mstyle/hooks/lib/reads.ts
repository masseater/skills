import { tmpdir } from "node:os";

import { Config, Effect, FileSystem, Path, Schema } from "effect";

/** @hime5 mstyle.hooks.lib.reads.reads-schema */
const ReadsSchema = Schema.Struct({ style: Schema.Boolean, usecase: Schema.Boolean });

export type Reads = typeof ReadsSchema.Type;

export const NOTHING_READ: Reads = { style: false, usecase: false };

/** @hime5 mstyle.hooks.lib.reads.reads-json */
const ReadsJson = Schema.fromJsonString(ReadsSchema);

const decodeReads = Schema.decodeUnknownEffect(ReadsJson);

const encodeReads = Schema.encodeEffect(ReadsJson);

export const mergeReads = (before: Reads, now: Reads): Reads => ({
  style: before.style || now.style,
  usecase: before.usecase || now.usecase,
});

export const readsChanged = (before: Reads, after: Reads): boolean =>
  before.style !== after.style || before.usecase !== after.usecase;

const readsFile = Effect.fn("readsFile")(function* readsFile(session: string) {
  const path = yield* Path.Path;
  const base = yield* Config.NonEmptyString("CLAUDE_PLUGIN_DATA").pipe(
    Config.withDefault(tmpdir()),
  );
  return path.join(base, "reads", `${session}.json`);
});

/** @internal */
export const loadReads = Effect.fn("loadReads")(function* loadReads(session: string) {
  const fs = yield* FileSystem.FileSystem;
  const file = yield* readsFile(session);
  return yield* fs.readFileString(file).pipe(
    Effect.flatMap(decodeReads),
    Effect.orElseSucceed(() => NOTHING_READ),
  );
});

/** @internal */
export const saveReads = Effect.fn("saveReads")(function* saveReads(session: string, reads: Reads) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const file = yield* readsFile(session);
  yield* fs.makeDirectory(path.dirname(file), { recursive: true });
  const text = yield* encodeReads(reads);
  yield* fs.writeFileString(file, text);
});
