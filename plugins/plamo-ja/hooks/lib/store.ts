import {
  Array as Arr,
  Clock,
  Duration,
  Effect,
  FileSystem,
  Number as Num,
  Option,
  Path,
  Schema,
  String as Str,
  pipe,
} from "effect";
import { Digest } from "effect/crypto";

import { MessageStateSchema, TranslationPairSchema, emptyMessageState } from "./schema.ts";
import type { MessageState, TranslationPair } from "./schema.ts";

const MESSAGE_LIFETIME_DAYS = 1;
const MESSAGE_LIFETIME = Duration.days(MESSAGE_LIFETIME_DAYS);
const UNSAFE = /[^\w-]/gu;
const HALF = 2;
const NONE = 0;
const LINE_BREAK = "\n";

type Area = "sessions" | "messages";

export type RewriteMode = "unknown" | "ok" | "refused";

export interface Store {
  readonly dataDir: string;
}

const PairLine = Schema.fromJsonString(TranslationPairSchema);
const decodePair = Schema.decodeUnknownEffect(PairLine);
const encodePair = Schema.encodeEffect(PairLine);
const MessageFile = Schema.fromJsonString(MessageStateSchema);
const decodeMessage = Schema.decodeUnknownEffect(MessageFile);
const encodeMessage = Schema.encodeEffect(MessageFile);
const encodeTexts = Schema.encodeEffect(Schema.fromJsonString(Schema.Array(Schema.String)));

const safeName = (id: string): string => {
  const safe = Str.replaceAll(UNSAFE, "_")(id);
  if (Str.isEmpty(safe)) {
    return "default";
  }
  return safe;
};

const sizeOf = (pair: TranslationPair): number => pair.en.length + pair.ja.length;

const totalOf = (pairs: readonly TranslationPair[]): number =>
  Num.sumAll(
    pipe(
      pairs,
      Arr.map((pair) => sizeOf(pair)),
    ),
  );

const keptFrom = (pairs: readonly TranslationPair[], budget: number): number => {
  const [, remaining] = Arr.mapAccum(pairs, totalOf(pairs), (left, pair): [number, number] => [
    left - sizeOf(pair),
    left,
  ]);
  return pipe(
    Arr.append(remaining, NONE),
    Arr.findFirstIndex((left) => left <= budget / HALF),
    Option.getOrElse(() => pairs.length),
  );
};

export const trimmed = (
  pairs: readonly TranslationPair[],
  budget: number,
): Option.Option<readonly TranslationPair[]> => {
  if (totalOf(pairs) <= budget) {
    return Option.none();
  }
  return Option.some(Arr.drop(pairs, keptFrom(pairs, budget)));
};

const digestOf = Effect.fn("digestOf")(function* digestOf(texts: readonly string[]) {
  const digest = yield* Digest.Digest;
  const json = yield* Effect.orDie(encodeTexts(texts));
  return yield* digest.digestHex(Digest.sha256, new TextEncoder().encode(json));
});

const fileOf = Effect.fn("fileOf")(function* fileOf(
  store: Store,
  area: Area,
  name: string,
) {
  const path = yield* Path.Path;
  return path.join(store.dataDir, area, name);
});

const sessionFile = (store: Store, sessionId: string, ext: string) =>
  fileOf(store, "sessions", `${safeName(sessionId)}${ext}`);

const writableFile = Effect.fn("writableFile")(function* writableFile(
  store: Store,
  area: Area,
  name: string,
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  yield* fs.makeDirectory(path.join(store.dataDir, area), { recursive: true });
  return yield* fileOf(store, area, name);
});

const sessionExists = Effect.fn("sessionExists")(function* sessionExists(
  store: Store,
  sessionId: string,
  ext: string,
) {
  const fs = yield* FileSystem.FileSystem;
  const target = yield* sessionFile(store, sessionId, ext);
  return yield* fs.exists(target);
});

const removeSession = Effect.fn("removeSession")(function* removeSession(
  store: Store,
  sessionId: string,
  ext: string,
) {
  const fs = yield* FileSystem.FileSystem;
  const target = yield* sessionFile(store, sessionId, ext);
  yield* fs.remove(target, { force: true });
});

const writeSession = Effect.fn("writeSession")(function* writeSession(
  store: Store,
  file: { readonly sessionId: string; readonly ext: string },
  text: string,
  flag: "a" | "w",
) {
  const fs = yield* FileSystem.FileSystem;
  const target = yield* writableFile(store, "sessions", `${safeName(file.sessionId)}${file.ext}`);
  yield* fs.writeFileString(target, text, { flag });
});

const linesOf = Effect.fn("linesOf")(function* linesOf(target: string) {
  const fs = yield* FileSystem.FileSystem;
  if (!(yield* fs.exists(target))) {
    return [];
  }
  const text = yield* fs.readFileString(target);
  return pipe(Str.split(text, LINE_BREAK), Arr.filter(Str.isNonEmpty));
});

const pairLines = Effect.fn("pairLines")(function* pairLines(pairs: readonly TranslationPair[]) {
  const lines = yield* Effect.forEach(pairs, (pair) => encodePair(pair), { concurrency: 1 });
  return pipe(
    lines,
    Arr.map((line) => `${line}${LINE_BREAK}`),
    Arr.join(""),
  );
});

export const isOn = Effect.fn("isOn")(function* isOn(
  store: Store,
  sessionId: string,
  defaultOn: boolean,
) {
  if (yield* sessionExists(store, sessionId, ".off")) {
    return false;
  }
  return defaultOn || (yield* sessionExists(store, sessionId, ".on"));
});

const switchesOf = (on: boolean): readonly [string, string] => {
  if (on) {
    return [".on", ".off"];
  }
  return [".off", ".on"];
};

export const setOn = Effect.fn("setOn")(function* setOn(
  store: Store,
  sessionId: string,
  on: boolean,
) {
  const [set, unset] = switchesOf(on);
  yield* writeSession(store, { sessionId, ext: set }, "", "w");
  yield* removeSession(store, sessionId, unset);
});

export const clearHistory = Effect.fn("clearHistory")(function* clearHistory(
  store: Store,
  sessionId: string,
) {
  yield* removeSession(store, sessionId, ".jsonl");
  yield* removeSession(store, sessionId, ".issued");
});

export const appendHistory = Effect.fn("appendHistory")(function* appendHistory(
  store: Store,
  sessionId: string,
  pairs: readonly TranslationPair[],
) {
  if (Arr.isReadonlyArrayEmpty(pairs)) {
    return;
  }
  const text = yield* pairLines(pairs);
  yield* writeSession(store, { sessionId, ext: ".jsonl" }, text, "a");
});

export const history = Effect.fn("history")(function* history(
  store: Store,
  sessionId: string,
  budget: number,
) {
  const target = yield* sessionFile(store, sessionId, ".jsonl");
  const lines = yield* linesOf(target);
  const all = yield* Effect.forEach(lines, (line) => decodePair(line), { concurrency: 1 });
  return yield* Option.match(trimmed(all, budget), {
    onNone: () => Effect.succeed(all),
    onSome: (kept) =>
      pairLines(kept).pipe(
        Effect.flatMap((text) => writeSession(store, { sessionId, ext: ".jsonl" }, text, "w")),
        Effect.as(kept),
      ),
  });
});

export const markIssued = Effect.fn("markIssued")(function* markIssued(
  store: Store,
  sessionId: string,
  texts: readonly string[],
) {
  const digest = yield* digestOf(texts);
  yield* writeSession(store, { sessionId, ext: ".issued" }, `${digest}${LINE_BREAK}`, "a");
});

export const wasIssued = Effect.fn("wasIssued")(function* wasIssued(
  store: Store,
  sessionId: string,
  texts: readonly string[],
) {
  const target = yield* sessionFile(store, sessionId, ".issued");
  const issued = yield* linesOf(target);
  const digest = yield* digestOf(texts);
  return Arr.contains(issued, digest);
});

export const rewriteMode = Effect.fn("rewriteMode")(function* rewriteMode(
  store: Store,
  sessionId: string,
) {
  if (yield* sessionExists(store, sessionId, ".rewrite-refused")) {
    return "refused" satisfies RewriteMode;
  }
  if (yield* sessionExists(store, sessionId, ".rewrite-ok")) {
    return "ok" satisfies RewriteMode;
  }
  return "unknown" satisfies RewriteMode;
});

export const setRewriteMode = (
  store: Store,
  sessionId: string,
  mode: "ok" | "refused",
): ReturnType<typeof writeSession> =>
  writeSession(store, { sessionId, ext: `.rewrite-${mode}` }, "", "w");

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
