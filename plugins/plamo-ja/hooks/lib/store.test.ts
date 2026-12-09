import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { expect, layer } from "@effect/vitest";
import { Array as Arr, Clock, Duration, Effect, FileSystem, Layer, Option, Path } from "effect";
import { Digest } from "effect/crypto";

import { pruneMessages, readMessage, writeMessage } from "./messages.ts";
import { emptyMessageState } from "./schema.ts";
import type { TranslationPair } from "./schema.ts";
import {
  appendHistory,
  clearHistory,
  history,
  isOn,
  markIssued,
  rewriteMode,
  setOn,
  setRewriteMode,
  wasIssued,
} from "./store.ts";
import type { Store } from "./store.ts";

/** @hime5 plamo-ja.hooks.lib.store.test.pair */
const PAIR = { en: "Hi.", ja: "やあ。" };
/** @hime5 plamo-ja.hooks.lib.store.test.small */
const SMALL = { en: "aaaa", ja: "bbbb" };
/** @hime5 plamo-ja.hooks.lib.store.test.later */
const LATER = { en: "cccc", ja: "dddd" };
/** @hime5 plamo-ja.hooks.lib.store.test.five */
const FIVE = { en: "12345", ja: "12345" };
/** @hime5 plamo-ja.hooks.lib.store.test.roomy */
const ROOMY = 100;
/** @hime5 plamo-ja.hooks.lib.store.test.tight */
const TIGHT = 20;
/** @hime5 plamo-ja.hooks.lib.store.test.sixty */
const SIXTY = 60;
/** @hime5 plamo-ja.hooks.lib.store.test.one */
const ONE = 1;
/** @hime5 plamo-ja.hooks.lib.store.test.three */
const THREE = 3;
/** @hime5 plamo-ja.hooks.lib.store.test.four */
const FOUR = 4;
/** @hime5 plamo-ja.hooks.lib.store.test.six */
const SIX = 6;
/** @hime5 plamo-ja.hooks.lib.store.test.old-days */
const OLD_DAYS = 2;
/** @hime5 plamo-ja.hooks.lib.store.test.old */
const OLD = Duration.days(OLD_DAYS);
/** @hime5 plamo-ja.hooks.lib.store.test.greeting */
const GREETING = ["こんにちは"];
/** @hime5 plamo-ja.hooks.lib.store.test.test-services */
const TestServices = Layer.mergeAll(nodeServices, Digest.layerWebCrypto);

type AppendFailure = Effect.Error<ReturnType<typeof appendHistory>>;

/** @hime5 plamo-ja.hooks.lib.store.test.fresh-store */
const freshStore = Effect.gen(function* freshStore() {
  const fs = yield* FileSystem.FileSystem;
  const dir = yield* fs.makeTempDirectoryScoped({ prefix: "plamo-ja-" });
  return { dataDir: dir } satisfies Store;
});

const appendedTimes = (
  store: Store,
  times: number,
  pair: TranslationPair,
): Effect.Effect<void, AppendFailure, FileSystem.FileSystem | Path.Path> =>
  Effect.forEach(
    Arr.makeBy(times, () => pair),
    (one) => appendHistory(store, "s", [one]),
    { concurrency: 1, discard: true },
  );

const modesOf = Effect.fn("modesOf")(function* modesOf(store: Store, defaultOn: boolean) {
  const first = yield* isOn(store, "a", defaultOn);
  const other = yield* isOn(store, "b", defaultOn);
  return [first, other];
});

const aged = Effect.fn("aged")(function* aged(store: Store, id: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const now = yield* Clock.currentTimeMillis;
  const old = now - Duration.toMillis(OLD);
  yield* fs.utimes(path.join(store.dataDir, "messages", `${id}.json`), old, old);
});

layer(TestServices)("Store のモード", (it) => {
  it.effect("セッションごとにモードを切り替える", () =>
    Effect.gen(function* modes() {
      const store = yield* freshStore;
      const before = yield* modesOf(store, false);
      yield* setOn(store, "a", true);
      const on = yield* modesOf(store, false);
      yield* setOn(store, "a", false);
      const off = yield* modesOf(store, false);

      expect([before, on, off]).toStrictEqual([
        [false, false],
        [true, false],
        [false, false],
      ]);
    }),
  );

  it.effect("既定でオンのときも、off にしたセッションはオフのまま", () =>
    Effect.gen(function* defaults() {
      const store = yield* freshStore;
      const before = yield* isOn(store, "a", true);
      yield* setOn(store, "a", false);
      const off = yield* isOn(store, "a", true);
      yield* setOn(store, "a", true);
      const on = yield* isOn(store, "a", true);

      expect([before, off, on]).toStrictEqual([true, false, true]);
    }),
  );

  it.effect("読むだけではデータディレクトリを作らない", () =>
    Effect.gen(function* readsOnly() {
      const fs = yield* FileSystem.FileSystem;
      const path = yield* Path.Path;
      const store = yield* freshStore;
      const on = yield* isOn(store, "s", false);
      yield* pruneMessages(store);
      const message = yield* readMessage(store, "m");
      const sessions = yield* fs.exists(path.join(store.dataDir, "sessions"));
      const messages = yield* fs.exists(path.join(store.dataDir, "messages"));

      expect([on, sessions, messages]).toStrictEqual([false, false, false]);
      expect(message).toStrictEqual(emptyMessageState);
    }),
  );
});

layer(TestServices)("Store の履歴", (it) => {
  it.effect("履歴を足し、reset で消す", () =>
    Effect.gen(function* resets() {
      const store = yield* freshStore;
      yield* appendHistory(store, "s", [PAIR]);
      const kept = yield* history(store, "s", ROOMY);
      yield* clearHistory(store, "s");
      const cleared = yield* history(store, "s", ROOMY);

      expect([kept, cleared]).toStrictEqual([[PAIR], []]);
    }),
  );

  it.effect("落とした後は、上限を超えるまで先頭を変えない", () =>
    Effect.gen(function* keeps() {
      const store = yield* freshStore;
      yield* appendedTimes(store, FOUR, SMALL);
      const dropped = yield* history(store, "s", TIGHT);
      yield* appendHistory(store, "s", [LATER]);
      const kept = yield* history(store, "s", TIGHT);

      expect(dropped).toHaveLength(ONE);
      expect(kept).toStrictEqual([SMALL, LATER]);
    }),
  );

  it.effect("上限に収まれば全部を返し、超えたら上限の半分まで一度に落とす", () =>
    Effect.gen(function* trims() {
      const store = yield* freshStore;
      yield* appendedTimes(store, SIX, FIVE);
      const all = yield* history(store, "s", SIXTY);
      yield* appendedTimes(store, FOUR, FIVE);
      const trimmed = yield* history(store, "s", SIXTY);

      expect([all.length, trimmed.length]).toStrictEqual([SIX, THREE]);
    }),
  );
});

layer(TestServices)("Store の書き換え状態", (it) => {
  it.effect("訳して渡した本文をセッションごとに覚え、reset で忘れる", () =>
    Effect.gen(function* issued() {
      const store = yield* freshStore;
      const before = yield* wasIssued(store, "s", GREETING);
      yield* markIssued(store, "s", GREETING);
      const marked = yield* wasIssued(store, "s", GREETING);
      const other = yield* wasIssued(store, "t", GREETING);
      yield* clearHistory(store, "s");
      const cleared = yield* wasIssued(store, "s", GREETING);

      expect([before, marked, other, cleared]).toStrictEqual([false, true, false, false]);
    }),
  );

  it.effect("書き換えの可否をセッションごとに持つ", () =>
    Effect.gen(function* rewriteModes() {
      const store = yield* freshStore;
      const unknown = yield* rewriteMode(store, "s");
      yield* setRewriteMode(store, "s", "refused");
      const refused = yield* rewriteMode(store, "s");

      expect([unknown, refused]).toStrictEqual(["unknown", "refused"]);
    }),
  );
});

layer(TestServices)("メッセージの状態", (it) => {
  it.effect("1 日より古いメッセージの状態だけを消す", () =>
    Effect.gen(function* prunes() {
      const store = yield* freshStore;
      const fence = { fence: Option.some("```"), done: {} };
      yield* writeMessage(store, "old", emptyMessageState);
      yield* writeMessage(store, "new", fence);
      yield* aged(store, "old");
      yield* pruneMessages(store);
      const pruned = yield* readMessage(store, "old");
      const kept = yield* readMessage(store, "new");

      expect([pruned, kept]).toStrictEqual([emptyMessageState, fence]);
    }),
  );
});
