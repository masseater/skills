import { addContext, defineHook, runHookWithServices } from "@r_masseater/agent-effect-plugins";
import type { HookInput } from "@r_masseater/agent-effect-plugins";
import { Effect, Option, Predicate, String as Str } from "effect";
import { Digest } from "effect/crypto";

import {
  CONTEXT_LIMIT,
  afterSteps,
  contextOf,
  planSteps,
  quietly,
  recordInjected,
  staleSkills,
  withInvokedSkills,
} from "./lib/index.ts";
import type { InvokedState, Step } from "./lib/index.ts";

/** @hime5 mstyle.hooks.skill-refresh.input */
type Input = HookInput<"PreToolUse"> | HookInput<"UserPromptSubmit">;

const plan = Effect.fn("plan")(function* plan(state: InvokedState) {
  const stale = yield* staleSkills(state);
  const steps = planSteps(state, stale, CONTEXT_LIMIT);
  return [steps, afterSteps(state, steps)] as const;
});

const sourceOf = (step: Step): string => {
  if (step.kind === "inject") {
    return `refresh:${step.reason}`;
  }
  return `ask:${step.reason}`;
};

const recorded = Effect.fn("recorded")(function* recorded(session: string, steps: readonly Step[]) {
  yield* Effect.forEach(
    steps,
    (step) =>
      recordInjected(session, {
        name: step.skill.name,
        sha: step.skill.sha,
        source: sourceOf(step),
      }),
    { concurrency: 1, discard: true },
  );
});

const refreshed = Effect.fn("refreshed")(function* refreshed(input: Input) {
  if (Str.isEmpty(input.session_id) || Predicate.isNotUndefined(input.agent_id)) {
    return Option.none<string>();
  }
  const steps = yield* withInvokedSkills(input.session_id, input.transcript_path, plan);
  if (Option.isNone(steps)) {
    return Option.none<string>();
  }
  yield* quietly(recorded(input.session_id, steps.value));
  return contextOf(steps.value);
});

/**
 * @hime5 mstyle.hooks.skill-refresh.skill-refresh
 * @internal
 */
export const skillRefresh = defineHook({
  entry: import.meta.url,
  on: { PreToolUse: {}, UserPromptSubmit: {} },
  timeout: 10,
  run: (input) =>
    refreshed(input).pipe(
      Effect.map((text) =>
        Option.match(text, {
          onNone: () => ({}),
          onSome: (context) => addContext(input.hook_event_name, context),
        }),
      ),
      Effect.tapError((failure) => Effect.logError(`mstyle skill-refresh: ${String(failure)}`)),
      Effect.orElseSucceed(() => ({})),
    ),
});

if (import.meta.main) {
  runHookWithServices(skillRefresh, {
    serviceName: "mstyle",
    services: Digest.layerWebCrypto,
  });
}
