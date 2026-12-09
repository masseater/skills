import { Clock, Duration, Effect, FileSystem, Option, Path, Schema } from "effect";

import { MessageStateSchema, emptyMessageState } from "./schema.ts";
import type { MessageState } from "./schema.ts";
import { fileOf, safeName, writableFile } from "./store.ts";
import type { Store } from "./store.ts";

/** @hime5 plamo-ja.hooks.lib.messages.message-lifetime-days */
const MESSAGE_LIFETIME_DAYS = 1;
/** @hime5 plamo-ja.hooks.lib.messages.message-lifetime */
const MESSAGE_LIFETIME = Duration.days(MESSAGE_LIFETIME_DAYS);

/** @hime5 plamo-ja.hooks.lib.messages.message-file */
const MessageFile = Schema.fromJsonString(MessageStateSchema);
const decodeMessage = Schema.decodeUnknownEffect(MessageFile);
const encodeMessage = Schema.encodeEffect(MessageFile);

/** @internal */
export const readMessage = Effect.fn("readMessage")(function* readMessage(
  store: Store,
  messageId: string,
) {
  const fs = yield* FileSystem.FileSystem;
  const target = yield* fileOf(store, "messages", `${safeName(messageId)}.json`);
  if (!(yield* fs.exists(target))) {
    return emptyMessageState;
  }
  const text = yield* fs.readFileString(target);
  return yield* decodeMessage(text);
});

/** @internal */
export const writeMessage = Effect.fn("writeMessage")(function* writeMessage(
  store: Store,
  messageId: string,
  state: MessageState,
) {
  const fs = yield* FileSystem.FileSystem;
  const target = yield* writableFile(store, "messages", `${safeName(messageId)}.json`);
  const text = yield* encodeMessage(state);
  yield* fs.writeFileString(target, text);
});

const pruneOne = Effect.fn("pruneOne")(function* pruneOne(target: string, now: number) {
  const fs = yield* FileSystem.FileSystem;
  const info = yield* fs.stat(target);
  const old = Option.exists(
    info.mtime,
    (mtime) => now - mtime.getTime() > Duration.toMillis(MESSAGE_LIFETIME),
  );
  yield* Effect.when(fs.remove(target, { force: true }), Effect.succeed(old));
});

/** @internal */
export const pruneMessages = Effect.fn("pruneMessages")(function* pruneMessages(store: Store) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const dir = path.join(store.dataDir, "messages");
  if (!(yield* fs.exists(dir))) {
    return;
  }
  const now = yield* Clock.currentTimeMillis;
  const names = yield* fs.readDirectory(dir);
  yield* Effect.forEach(names, (name) => pruneOne(path.join(dir, name), now), {
    concurrency: 1,
    discard: true,
  });
});
