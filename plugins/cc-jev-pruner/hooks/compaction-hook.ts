import type { SessionMessage } from "claude-code";

import { backendOf } from "./backend.js";
import type { HookConfig } from "./compaction-config.js";
import { FALLBACK, TOAST_MS, logDecisions, outcomeOf } from "./compaction-session.js";
import type { CompactOutcome } from "./compaction-session.js";
import { compact } from "./compaction.js";
import { Engine, notify } from "./engine.js";
import { askerOf } from "./jev.js";
import type { Options } from "./options.js";
import { makeTally, writeRequestLog } from "./request-log.js";
import { Cause, Effect, Option, Predicate, String as Str, pipe } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-compaction-hook.hook */
const HOOK = "compaction";
/** @hime5 cc-jev-pruner.hooks-compaction-hook.none */
const NONE = 0;

const reasonOf = (failure: unknown): string =>
  pipe(
    Option.liftPredicate(failure, Predicate.hasProperty("reason")),
    Option.map((value) => String(value.reason)),
    Option.getOrElse(() => String(failure)),
  );

const fallbackFor = (cause: Cause.Cause<unknown>): Effect.Effect<CompactOutcome, never, Engine> => {
  const reason = pipe(cause, Cause.squash, reasonOf);
  return Effect.as(notify(`fallback to built-in summary (${reason})`, TOAST_MS), FALLBACK);
};

export const compactSession = Effect.fn("compactSession")(function* compactSession(
  messages: readonly SessionMessage[],
  config: HookConfig,
  options: Options,
) {
  const backend = yield* backendOf(options, HOOK);
  const tally = yield* makeTally;
  const outcome = yield* Effect.gen(function* compacted() {
    if (Str.isEmpty(backend.apiKey)) {
      return yield* Effect.fail("no OpenRouter API key is configured");
    }
    const result = yield* compact(messages, askerOf(backend, tally), config.compact);
    yield* logDecisions(result);
    return yield* outcomeOf({ messages, config, result });
  }).pipe(Effect.catchCause((cause) => fallbackFor(cause)));
  yield* writeRequestLog(HOOK, backend.model, tally);
  return outcome;
});

export const shouldCompact = Effect.fn("shouldCompact")(function* shouldCompact(
  config: HookConfig,
) {
  const engine = yield* Engine;
  const usage = yield* Effect.promise(() => engine.usage());
  const used = Option.getOrElse(Option.fromUndefinedOr(usage.context.percent), () => NONE);
  return used >= config.compactAtPercent;
});
