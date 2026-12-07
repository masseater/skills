import { Effect, Option, String as Str } from "effect";

import { nowIso } from "./hook-input.ts";
import { append } from "./spool.ts";
import { destination } from "./telemetry.ts";

export interface Injection {
  readonly name: string;
  readonly sha: string;
  readonly source: string;
}

/** @internal */
export const recordInjected = Effect.fn("recordInjected")(function* recordInjected(
  session: string,
  injection: Injection,
) {
  const to = yield* destination();
  if (Option.isNone(to) || Str.isEmpty(session)) {
    return;
  }
  const at = yield* nowIso;
  yield* append(session, { at, kind: "injected", ...injection });
});
