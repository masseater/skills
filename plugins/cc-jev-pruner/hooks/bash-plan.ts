import type { SessionMessage } from "claude-code";

import { backendOf } from "./backend.ts";
import type { JevBackend } from "./backend.ts";
import { goalFromMessages } from "./bash-config.ts";
import type { BashRecord } from "./bash-record.ts";
import type { Step } from "./bash-steps.ts";
import { skipWhen, traced } from "./bash-trace.ts";
import type { Skipped } from "./bash-trace.ts";
import { sessionMessages } from "./engine.ts";
import { recoveryFooter } from "./output-render.ts";
import {
  Array as Arr,
  Effect,
  Number as Num,
  Option,
  String as Str,
  pipe,
} from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-bash-plan.hook */
export const HOOK = "bash-output";
/** @hime5 cc-jev-pruner.hooks-bash-plan.archive-dir */
export const ARCHIVE_DIR = ".claude/fast-jev-output";
/** @hime5 cc-jev-pruner.hooks-bash-plan.visible-chars-per-request */
const VISIBLE_CHARS_PER_REQUEST = 192;
/** @hime5 cc-jev-pruner.hooks-bash-plan.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.hooks-bash-plan.one */
const ONE = 1;

/** @hime5 cc-jev-pruner.hooks-bash-plan.bash-plan */
export interface BashPlan {
  readonly backend: JevBackend;
  readonly messages: readonly SessionMessage[];
  readonly goal: string;
  readonly path: Option.Option<string>;
  readonly maxChars: Option.Option<number>;
  readonly requestLimit: number;
}

const visibleChars = (step: Step): Option.Option<number> =>
  Option.map(Option.fromUndefinedOr(step.call.answer.text), (text) => Str.length(text));

const budgetOf = (step: Step, record: BashRecord): Option.Option<number> => {
  if (Option.isNone(record.persisted)) {
    return Option.none();
  }
  const configured = Option.liftPredicate(
    step.context.config.persistedMaxChars,
    (chars) => chars > NONE,
  );
  return Arr.match(Arr.getSomes([configured, visibleChars(step)]), {
    onEmpty: () => Option.none(),
    onNonEmpty: (limits) => Option.some(Arr.min(limits, Num.Order)),
  });
};

const requestLimitOf = (step: Step, budget: Option.Option<number>, combined: string): number => {
  const shown = Option.getOrElse(visibleChars(step), () => Str.length(combined));
  const visible = Option.match(budget, {
    onNone: () => shown,
    onSome: (limit) => Math.min(limit, shown),
  });
  const wanted = Math.max(ONE, Math.ceil(visible / VISIBLE_CHARS_PER_REQUEST));
  return Math.min(ONE + step.context.config.maxScoringRequests, wanted);
};

const pathOf = (step: Step, record: BashRecord): Option.Option<string> =>
  pipe(
    record.persisted,
    Option.orElse(() => Option.some(`${ARCHIVE_DIR}/bash-${step.call.toolUseId}.txt`)),
  );

const backendWithKey = Effect.fn("backendWithKey")(function* backendWithKey(step: Step) {
  yield* traced(step.trace, { stage: "credentials" });
  const backend = yield* backendOf(step.context.options, HOOK);
  yield* traced(step.trace, { model: backend.model });
  yield* skipWhen(step.trace, "missing_key", Str.isEmpty(backend.apiKey));
  return backend;
});

const skipFooterOverBudget = (
  step: Step,
  path: Option.Option<string>,
  maxChars: Option.Option<number>,
): Effect.Effect<void, Skipped> => {
  const footer = pipe(path, recoveryFooter, Str.length);
  const over = pipe(
    maxChars,
    Option.exists((limit) => limit <= footer),
  );
  return skipWhen(step.trace, "footer_exceeds_budget", over);
};

export const planned = Effect.fn("planned")(function* planned(
  step: Step,
  record: BashRecord,
  combined: string,
) {
  const backend = yield* backendWithKey(step);
  yield* traced(step.trace, { stage: "history" });
  const messages = yield* sessionMessages();
  const path = pathOf(step, record);
  const maxChars = budgetOf(step, record);
  yield* traced(step.trace, {
    modelVisibleBudgetChars: maxChars,
    requestLimit: Option.some(requestLimitOf(step, maxChars, combined)),
  });
  yield* skipFooterOverBudget(step, path, maxChars);
  const goal = goalFromMessages(messages);
  const requestLimit = requestLimitOf(step, maxChars, combined);
  return { backend, messages, goal, path, maxChars, requestLimit } satisfies BashPlan;
});
