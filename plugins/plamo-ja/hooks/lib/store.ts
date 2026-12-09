import {
  Array as Arr,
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

import { TranslationPairSchema } from "./schema.ts";
import type { TranslationPair } from "./schema.ts";

/** @hime5 plamo-ja.hooks.lib.store.unsafe */
const UNSAFE = /[^\w-]/gu;
/** @hime5 plamo-ja.hooks.lib.store.half */
const HALF = 2;
/** @hime5 plamo-ja.hooks.lib.store.none */
const NONE = 0;
/** @hime5 plamo-ja.hooks.lib.store.line-break */
const LINE_BREAK = "\n";

/** @hime5 plamo-ja.hooks.lib.store.area */
export type Area = "sessions" | "messages";

/** @hime5 plamo-ja.hooks.lib.store.rewrite-mode */
export type RewriteMode = "unknown" | "ok" | "refused";

/** @hime5 plamo-ja.hooks.lib.store.store */
export interface Store {
  readonly dataDir: string;
}

/** @hime5 plamo-ja.hooks.lib.store.pair-line */
const PairLine = Schema.fromJsonString(TranslationPairSchema);
const decodePair = Schema.decodeUnknownEffect(PairLine);
const encodePair = Schema.encodeEffect(PairLine);
const encodeTexts = Schema.encodeEffect(Schema.fromJsonString(Schema.Array(Schema.String)));

export const safeName = (id: string): string => {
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

/** @internal */
export const fileOf = Effect.fn("fileOf")(function* fileOf(store: Store, area: Area, name: string) {
  const path = yield* Path.Path;
  return path.join(store.dataDir, area, name);
});

const sessionFile = (
  store: Store,
  sessionId: string,
  ext: string,
): Effect.Effect<string, never, Path.Path> =>
  fileOf(store, "sessions", `${safeName(sessionId)}${ext}`);

/** @internal */
export const writableFile = Effect.fn("writableFile")(function* writableFile(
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

/** @hime5 plamo-ja.hooks.lib.store.session-file */
interface SessionFile {
  readonly sessionId: string;
  readonly ext: string;
}

/** @hime5 plamo-ja.hooks.lib.store.content */
interface Content {
  readonly text: string;
  readonly flag: "a" | "w";
}

const writeSession = Effect.fn("writeSession")(function* writeSession(
  store: Store,
  file: SessionFile,
  content: Content,
) {
  const fs = yield* FileSystem.FileSystem;
  const target = yield* writableFile(store, "sessions", `${safeName(file.sessionId)}${file.ext}`);
  yield* fs.writeFileString(target, content.text, { flag: content.flag });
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

/** @internal */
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

/** @internal */
export const setOn = Effect.fn("setOn")(function* setOn(
  store: Store,
  sessionId: string,
  on: boolean,
) {
  const [set, unset] = switchesOf(on);
  yield* writeSession(store, { sessionId, ext: set }, { text: "", flag: "w" });
  yield* removeSession(store, sessionId, unset);
});

/** @internal */
export const clearHistory = Effect.fn("clearHistory")(function* clearHistory(
  store: Store,
  sessionId: string,
) {
  yield* removeSession(store, sessionId, ".jsonl");
  yield* removeSession(store, sessionId, ".issued");
});

/** @internal */
export const appendHistory = Effect.fn("appendHistory")(function* appendHistory(
  store: Store,
  sessionId: string,
  pairs: readonly TranslationPair[],
) {
  if (Arr.isReadonlyArrayEmpty(pairs)) {
    return;
  }
  const text = yield* pairLines(pairs);
  yield* writeSession(store, { sessionId, ext: ".jsonl" }, { text, flag: "a" });
});

/** @internal */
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
        Effect.flatMap((text) =>
          writeSession(store, { sessionId, ext: ".jsonl" }, { text, flag: "w" }),
        ),
        Effect.as(kept),
      ),
  });
});

/** @internal */
export const markIssued = Effect.fn("markIssued")(function* markIssued(
  store: Store,
  sessionId: string,
  texts: readonly string[],
) {
  const digest = yield* digestOf(texts);
  yield* writeSession(
    store,
    { sessionId, ext: ".issued" },
    { text: `${digest}${LINE_BREAK}`, flag: "a" },
  );
});

/** @internal */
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

/** @internal */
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

/** @internal */
export const setRewriteMode = (
  store: Store,
  sessionId: string,
  mode: Exclude<RewriteMode, "unknown">,
): ReturnType<typeof writeSession> =>
  writeSession(store, { sessionId, ext: `.rewrite-${mode}` }, { text: "", flag: "w" });
