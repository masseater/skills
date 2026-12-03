import { Console, DateTime, Effect, Schema } from "effect";

const noText = Effect.succeed("");

export const emptyString = Schema.String.pipe(Schema.withDecodingDefaultKey(noText));

/** @internal */
export const nowIso = DateTime.now.pipe(Effect.map((now) => DateTime.formatIso(now)));

export const quietly = <Value, Failure, Needs>(
  effect: Effect.Effect<Value, Failure, Needs>,
): Effect.Effect<void, never, Needs> =>
  effect.pipe(
    Effect.tapError((failure) => Console.error(`mstyle telemetry: ${String(failure)}`)),
    Effect.ignore,
  );
