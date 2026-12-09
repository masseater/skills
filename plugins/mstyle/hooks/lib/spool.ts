import { tmpdir } from "node:os";

import { Effect, FileSystem, Path, Schema, String as Str } from "effect";

/** @hime5 mstyle.hooks.lib.spool.dir-name */
const DIR_NAME = "mstyle-telemetry";
/** @hime5 mstyle.hooks.lib.spool.unsafe */
const UNSAFE = /[^A-Za-z0-9_-]/gu;

const safe = (session: string): string => Str.replaceAll(UNSAFE, "_")(session);

const fileOf = Effect.fn("fileOf")(function* fileOf(session: string, suffix: string) {
  const path = yield* Path.Path;
  const dir = path.join(tmpdir(), DIR_NAME);
  return { dir, file: path.join(dir, `${safe(session)}.${suffix}`) };
});

const encodeJson = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));

/** @internal */
export const spoolPath = Effect.fn("spoolPath")(function* spoolPath(session: string) {
  const { file } = yield* fileOf(session, "spool.jsonl");
  return file;
});

/** @internal */
export const cursorPath = Effect.fn("cursorPath")(function* cursorPath(session: string) {
  const { file } = yield* fileOf(session, "cursor.json");
  return file;
});

/** @internal */
export const append = Effect.fn("append")(function* append(session: string, line: unknown) {
  const fs = yield* FileSystem.FileSystem;
  const { dir, file } = yield* fileOf(session, "spool.jsonl");
  yield* fs.makeDirectory(dir, { recursive: true });
  const text = yield* encodeJson(line);
  yield* fs.writeFileString(file, `${text}\n`, { flag: "a" });
});

/** @internal */
export const readSpool = Effect.fn("readSpool")(function* readSpool(session: string) {
  const fs = yield* FileSystem.FileSystem;
  const file = yield* spoolPath(session);
  return yield* fs.readFileString(file).pipe(Effect.orElseSucceed(() => ""));
});

const unsent = (now: string, sent: string): string => {
  if (Str.startsWith(sent)(now)) {
    return Str.slice(sent.length)(now);
  }
  return now;
};

/** @internal */
export const dropSent = Effect.fn("dropSent")(function* dropSent(session: string, sent: string) {
  const fs = yield* FileSystem.FileSystem;
  const file = yield* spoolPath(session);
  const now = yield* readSpool(session);
  yield* fs.writeFileString(file, unsent(now, sent));
});

/** @internal */
export const writeCursor = Effect.fn("writeCursor")(function* writeCursor(
  session: string,
  cursor: unknown,
) {
  const fs = yield* FileSystem.FileSystem;
  const { dir, file } = yield* fileOf(session, "cursor.json");
  yield* fs.makeDirectory(dir, { recursive: true });
  const text = yield* encodeJson(cursor);
  yield* fs.writeFileString(file, text);
});
