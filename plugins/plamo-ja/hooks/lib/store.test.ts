import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { Digest } from "effect/crypto";
import { expect, layer } from "@effect/vitest";
import { Array as Arr, Duration, Effect, FileSystem, Layer, Option, Path } from "effect";

import { emptyMessageState } from "./schema.ts";
import { appendHistory, clearHistory, history, isOn, markIssued, pruneMessages, readMessage, rewriteMode, setOn, setRewriteMode, wasIssued, writeMessage } from "./store.ts";
import type { Store } from "./store.ts";

const PAIR = { en: "Hi.", ja: "やあ。" };
const SMALL = { en: "aaaa", ja: "bbbb" };
const LATER = { en: "cccc", ja: "dddd" };
const FIVE = { en: "12345", ja: "12345" };
const ROOMY = 100;
const TIGHT = 20;
const SIXTY = 60;
const FOUR = 4;
const SIX = 6;
const THREE = 3;
const OLD = Duration.days(2);

const freshStore = Effect.gen(function* freshStore() {
  const fs = yield* FileSystem.FileSystem;
  const dir = yield* fs.makeTempDirectoryScoped({ prefix: "plamo-ja-" });
  return { dataDir: dir } satisfies Store;
});

const appendedTimes = (
  store: Store,
  times: number,
  pair: typeof SMALL,
) =>
  Effect.forEach(
    Arr.makeBy(times, () => pair),
    (one) => appendHistory(store, "s", [one]),
    {
      concurrency: 1,
      discard: true,
    },
  );

layer(Layer.mergeAll(nodeServices, Digest.layerWebCrypto))("Store", (it) => {
  it.effect("セッションごとにモードを切り替える", () =>
    Effect.gen(function* modes() {
      const store = yield* freshStore;
      expect(yield* isOn(store, "a", false)).toBe(false);
      yield* setOn(store, "a", true);
      expect(yield* isOn(store, "a", false)).toBe(true);
      expect(yield* isOn(store, "b", false)).toBe(false);
      yield* setOn(store, "a", false);
      expect(yield* isOn(store, "a", false)).toBe(false);
    }),
  );

  it.effect("既定でオンのときも、off にしたセッションはオフのまま", () =>
    Effect.gen(function* defaults() {
      const store = yield* freshStore;
      expect(yield* isOn(store, "a", true)).toBe(true);
      yield* setOn(store, "a", false);
      expect(yield* isOn(store, "a", true)).toBe(false);
      yield* setOn(store, "a", true);
      expect(yield* isOn(store, "a", true)).toBe(true);
    }),
  );

  it.effect("履歴を足し、reset で消す", () =>
    Effect.gen(function* resets() {
      const store = yield* freshStore;
      yield* appendHistory(store, "s", [PAIR]);
      expect(yield* history(store, "s", ROOMY)).toStrictEqual([PAIR]);
      yield* clearHistory(store, "s");
      expect(yield* history(store, "s", ROOMY)).toStrictEqual([]);
    }),
  );

  it.effect("1 日より古いメッセージの状態だけを消す", () =>
    Effect.gen(function* prunes() {
      const fs = yield* FileSystem.FileSystem;
      const path = yield* Path.Path;
      const store = yield* freshStore;
      yield* writeMessage(store, "old", emptyMessageState);
      yield* writeMessage(store, "new", { fence: Option.some("```"), done: {} });
      const old = new Date(Date.now() - Duration.toMillis(OLD));
      yield* fs.utimes(path.join(store.dataDir, "messages", "old.json"), old, old);
      yield* pruneMessages(store, );
      expect(yield* readMessage(store, "old")).toStrictEqual(emptyMessageState);
      expect((yield* readMessage(store, "new")).fence).toStrictEqual(Option.some("```"));
    }),
  );

  it.effect("落とした後は、上限を超えるまで先頭を変えない", () =>
    Effect.gen(function* keeps() {
      const store = yield* freshStore;
      yield* appendedTimes(store, FOUR, SMALL);
      expect(yield* history(store, "s", TIGHT)).toHaveLength(1);
      yield* appendHistory(store, "s", [LATER]);
      expect(yield* history(store, "s", TIGHT)).toStrictEqual([SMALL, LATER]);
    }),
  );

  it.effect("読むだけではデータディレクトリを作らない", () =>
    Effect.gen(function* readsOnly() {
      const fs = yield* FileSystem.FileSystem;
      const path = yield* Path.Path;
      const store = yield* freshStore;
      expect(yield* isOn(store, "s", false)).toBe(false);
      yield* pruneMessages(store, );
      expect(yield* readMessage(store, "m")).toStrictEqual(emptyMessageState);
      expect(yield* fs.exists(path.join(store.dataDir, "sessions"))).toBe(false);
      expect(yield* fs.exists(path.join(store.dataDir, "messages"))).toBe(false);
    }),
  );
});

layer(Layer.mergeAll(nodeServices, Digest.layerWebCrypto))("履歴の切り出し", (it) => {
  it.effect("上限に収まれば全部を返し、超えたら上限の半分まで一度に落とす", () =>
    Effect.gen(function* trims() {
      const store = yield* freshStore;
      yield* appendedTimes(store, SIX, FIVE);
      expect(yield* history(store, "s", SIXTY)).toHaveLength(SIX);
      yield* appendedTimes(store, FOUR, FIVE);
      expect(yield* history(store, "s", SIXTY)).toHaveLength(THREE);
    }),
  );

  it.effect("訳して渡した本文を覚え、書き換えの可否をセッションごとに持つ", () =>
    Effect.gen(function* issued() {
      const store = yield* freshStore;
      expect(yield* wasIssued(store, "s", ["こんにちは"])).toBe(false);
      yield* markIssued(store, "s", ["こんにちは"]);
      expect(yield* wasIssued(store, "s", ["こんにちは"])).toBe(true);
      expect(yield* wasIssued(store, "t", ["こんにちは"])).toBe(false);
      expect(yield* rewriteMode(store, "s")).toBe("unknown");
      yield* setRewriteMode(store, "s", "refused");
      expect(yield* rewriteMode(store, "s")).toBe("refused");
      yield* clearHistory(store, "s");
      expect(yield* wasIssued(store, "s", ["こんにちは"])).toBe(false);
    }),
  );
});
