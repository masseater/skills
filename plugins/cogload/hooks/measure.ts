import { Engine } from "./engine.js";
import { Array as Arr, Effect, Option, Schema, pipe } from "./vendor/effect.js";

/** @hime5 cogload.hooks.measure.measure */
export interface Measure {
  readonly hook: "short-report" | "source-check";
  readonly at: number;
  readonly ms: number;
  readonly chars: number;
  readonly units: number;
  readonly dropped: number;
  readonly isShortened: boolean;
}

/** @hime5 cogload.hooks.measure.key */
const KEY = "measure";
/** @hime5 cogload.hooks.measure.kept */
const KEPT = 2000;

const decodeList = Schema.decodeUnknownOption(Schema.Array(Schema.Unknown));

export const record = Effect.fn("record")(function* record(entry: Measure) {
  const engine = yield* Engine;
  const stored = yield* Effect.promise(() => engine.storeGet(KEY));
  const list = Option.getOrElse(decodeList(stored), (): readonly unknown[] => []);
  const kept = pipe(Arr.append(list, entry), Arr.takeRight(KEPT));
  yield* Effect.promise(() => engine.storeSet(KEY, kept));
});
