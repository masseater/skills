import type { HttpResponse } from "claude-code";
import { expect, test } from "claude-code/testing";

import { jsonParsed } from "./backend.js";
import { answering, bodyOf } from "./bash.test.support.js";
import { resolveHookConfig } from "./compaction-config.js";
import { compactSession } from "./compaction-hook.js";
import type { CompactOutcome } from "./compaction-session.js";
import { DECIDED, TRANSCRIPT, handles, secondKept } from "./compaction-session.test.support.js";
import { withEngine } from "./output.test.support.js";
import {
  Array as Arr,
  Effect,
  MutableRef,
  Option,
  Predicate,
  Record as Rec,
  pipe,
} from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-compaction-hook-test.one */
const ONE = 1;
/** @hime5 cc-jev-pruner.hooks-compaction-hook-test.at-percent */
const AT_PERCENT = 60;
/** @hime5 cc-jev-pruner.hooks-compaction-hook-test.min-reduction */
const MIN_REDUCTION = 0.25;
/** @hime5 cc-jev-pruner.hooks-compaction-hook-test.keep */
const KEEP = 0.3;
/** @hime5 cc-jev-pruner.hooks-compaction-hook-test.state */
const STATE = 1000;
/** @hime5 cc-jev-pruner.hooks-compaction-hook-test.server-error */
const SERVER_ERROR = 500;

test("the hook configuration reads userConfig values and falls back to defaults", () => {
  expect(resolveHookConfig({})).toEqual({
    compact: {},
    compactAtPercent: AT_PERCENT,
    minReductionRatio: MIN_REDUCTION,
  });
  expect(
    resolveHookConfig({
      keepThreshold: KEEP,
      maxStateTokens: STATE,
      goal: "g",
      compactAtPercent: "no",
    }),
  ).toEqual({
    compact: { keepThreshold: KEEP, maxStateTokens: STATE, goal: "g" },
    compactAtPercent: AT_PERCENT,
    minReductionRatio: MIN_REDUCTION,
  });
});

/** @hime5 cc-jev-pruner.hooks-compaction-hook-test.session */
interface Session {
  readonly bodies: MutableRef.MutableRef<readonly string[]>;
  readonly logs: MutableRef.MutableRef<readonly string[]>;
}

const sessionOf = (): Session => ({
  bodies: MutableRef.make<readonly string[]>([]),
  logs: MutableRef.make<readonly string[]>([]),
});

const engineFor = (
  session: Session,
  respond: (body: string) => Promise<HttpResponse>,
): ReturnType<typeof withEngine> =>
  withEngine({
    fetch: (_url, init) => {
      const body = bodyOf(init);
      MutableRef.update(session.bodies, (bodies) => [...bodies, body]);
      return respond(body);
    },
    log: (text) => {
      MutableRef.update(session.logs, (logs) => [...logs, text]);
    },
  });

/** @hime5 cc-jev-pruner.hooks-compaction-hook-test.config */
const config = resolveHookConfig({ preserveRecentMessages: ONE });

const modelOf = (body: string): unknown =>
  pipe(
    jsonParsed(body),
    Option.filter((value) => Predicate.isObject(value)),
    Option.flatMap((value) => Rec.get(Rec.fromEntries(Rec.toEntries(value)), "model")),
    Option.getOrNull,
  );

const keptHandles = (outcome: CompactOutcome): readonly string[] => {
  if (outcome.kind === "compacted") {
    return handles(outcome.messages);
  }
  return [];
};

const failing = (): Promise<HttpResponse> =>
  Promise.resolve({ status: SERVER_ERROR, ok: false, headers: {}, text: "x" });

test("a session compacts over the engine fetch and keeps the untouched handles", () => {
  const session = sessionOf();
  const running = engineFor(session, answering(secondKept));
  return Effect.runPromise(
    Effect.gen(function* compacted() {
      const outcome = yield* running(
        compactSession(TRANSCRIPT, config, { openrouter_api_key: "k" }),
      );
      const bodies = MutableRef.get(session.bodies);
      const first = Option.getOrElse(Arr.head(bodies), () => "");

      expect([
        bodies.length,
        modelOf(first),
        outcome.kind,
        keptHandles(outcome),
        session.logs.pipe(MutableRef.get, Arr.contains(DECIDED)),
      ]).toEqual([
        ONE,
        "respan/span-01-lite",
        "compacted",
        ["h-0", "h-tool-2", "r-tool-2", "h-5", "h-6"],
        true,
      ]);
    }),
  );
});

test("a missing key and a failed request fall back to the built-in summary", () => {
  const unkeyed = engineFor(sessionOf(), answering(secondKept));
  const broken = engineFor(sessionOf(), failing);
  return Effect.runPromise(
    Effect.gen(function* fallback() {
      const noKey = yield* unkeyed(compactSession(TRANSCRIPT, config, {}));
      const failed = yield* broken(compactSession(TRANSCRIPT, config, { openrouter_api_key: "k" }));

      expect([noKey, failed]).toEqual([{ kind: "fallback" }, { kind: "fallback" }]);
    }),
  );
});
