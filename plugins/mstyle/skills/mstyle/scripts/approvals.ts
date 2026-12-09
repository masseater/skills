import { Array as Arr, Clock, Effect, Option, Order, Ref, Result, pipe } from "effect";

import { APPROVAL_SECONDS, NO_RETRY, RETRIES, TICK, attempt, pace, poll } from "./approval.ts";
import type { Approval, Job } from "./approval.ts";
import { npmFailure, say } from "./npm-registry.ts";
import type { Options, Session } from "./npm-registry.ts";

/** @hime5 mstyle.mstyle.approvals.pending */
interface Pending {
  readonly job: Job;
  readonly index: number;
  readonly approval: Approval;
}

/** @hime5 mstyle.mstyle.approvals.state */
interface State {
  readonly done: readonly (readonly [number, unknown])[];
  readonly open: readonly Pending[];
  readonly unfinished: readonly string[];
}

/** @hime5 mstyle.mstyle.approvals.writing */
interface Writing {
  readonly session: Session;
  readonly options: Options;
  readonly state: Ref.Ref<State>;
  readonly deadline: number;
}

/** @hime5 mstyle.mstyle.approvals.done */
interface Done {
  readonly _tag: "Done";
  readonly index: number;
  readonly value: unknown;
}

/** @hime5 mstyle.mstyle.approvals.first */
type First = Done | Pending;

/** @hime5 mstyle.mstyle.approvals.gone */
const GONE = 404;
/** @hime5 mstyle.mstyle.approvals.milliseconds */
const MILLISECONDS = 1000;
/** @hime5 mstyle.mstyle.approvals.sequential */
const sequential = { concurrency: 1 } as const;

const firstTry = Effect.fn("firstTry")(function* firstTry(job: Job, index: number) {
  const outcome = yield* Effect.result(attempt(job, Option.none(), RETRIES));
  if (Result.isSuccess(outcome)) {
    yield* say("DONE", job.label);
    return { _tag: "Done", index, value: outcome.success } satisfies First;
  }
  const { failure } = outcome;
  if (failure.authUrl === "" || failure.doneUrl === "") {
    return yield* failure;
  }
  yield* pace;
  return {
    job,
    index,
    approval: { url: failure.authUrl, doneUrl: failure.doneUrl },
  } satisfies First;
});

const isOpen = (state: State, item: Pending): boolean => Arr.contains(state.open, item);

const without = (state: State, item: Pending): State => ({
  ...state,
  open: pipe(
    state.open,
    Arr.filter((other) => other !== item),
  ),
});

const unfinishedAs = Effect.fn("unfinishedAs")(function* unfinishedAs(
  writing: Writing,
  item: Pending,
  line: string,
) {
  yield* Ref.update(writing.state, (state) => ({
    ...without(state, item),
    unfinished: [...state.unfinished, item.job.label],
  }));
  yield* say(line, item.job.label);
});

const finished = Effect.fn("finished")(function* finished(
  writing: Writing,
  item: Pending,
  [value, note]: readonly [unknown, string],
) {
  yield* Ref.update(writing.state, (state) => ({
    ...without(state, item),
    done: [...state.done, [item.index, value] as const],
  }));
  yield* say("DONE", `${item.job.label}${note}`);
});

const reused = Effect.fn("reused")(function* reused(writing: Writing, other: Pending) {
  const outcome = yield* Effect.result(attempt(other.job, Option.none(), NO_RETRY));
  if (Result.isSuccess(outcome)) {
    yield* finished(writing, other, [outcome.success, " (no approval needed)"]);
  }
});

const written = Effect.fn("written")(function* written(
  writing: Writing,
  item: Pending,
  token: string,
) {
  yield* pace;
  const outcome = yield* Effect.result(attempt(item.job, Option.some(token), RETRIES));
  if (Result.isFailure(outcome)) {
    yield* unfinishedAs(writing, item, "FAILED");
    return;
  }
  yield* finished(writing, item, [outcome.success, ""]);
  const state = yield* Ref.get(writing.state);
  yield* Effect.forEach(state.open, (other) => reused(writing, other), sequential);
});

const visited = Effect.fn("visited")(function* visited(writing: Writing, item: Pending) {
  const state = yield* Ref.get(writing.state);
  if (!isOpen(state, item)) {
    return;
  }
  const polled = yield* poll(writing.session, writing.options, item.approval.doneUrl);
  if (polled.status === GONE) {
    yield* unfinishedAs(writing, item, "EXPIRED");
  }
  yield* Option.match(polled.token, {
    onNone: () => Effect.void,
    onSome: (token) => written(writing, item, token),
  });
});

const rounds = (writing: Writing): Effect.Effect<void> =>
  Effect.gen(function* round() {
    const state = yield* Ref.get(writing.state);
    const now = yield* Clock.currentTimeMillis;
    if (Arr.isReadonlyArrayEmpty(state.open) || now >= writing.deadline) {
      return;
    }
    yield* Effect.forEach(state.open, (item) => visited(writing, item), sequential);
    yield* Effect.sleep(TICK);
    yield* rounds(writing);
  });

const announced = Effect.fn("announced")(function* announced(pending: readonly Pending[]) {
  yield* Effect.forEach(
    pending,
    (item) => say("APPROVAL", `${item.approval.url} ${item.job.label}`),
    sequential,
  );
  if (Arr.isReadonlyArrayNonEmpty(pending)) {
    yield* say("APPROVALS", String(pending.length));
  }
});

const isPending = (first: First): first is Pending => !("_tag" in first);

const isDone = (first: First): first is Done => "_tag" in first;

const indexOf = ([index]: readonly [number, unknown]): number => index;

const leftOf = Effect.fn("leftOf")(function* leftOf(state: State) {
  yield* Effect.forEach(state.open, (item) => say("EXPIRED", item.job.label), sequential);
  const unfinished = [
    ...state.unfinished,
    ...pipe(
      state.open,
      Arr.map((item) => item.job.label),
    ),
  ];
  yield* pipe(
    Option.liftPredicate(unfinished, Arr.isReadonlyArrayNonEmpty),
    Option.match({
      onNone: () => Effect.void,
      onSome: (labels) => Effect.fail(npmFailure(`not completed: ${Arr.join(labels, ", ")}`)),
    }),
  );
});

const valuesOf = (firsts: readonly First[], state: State): readonly unknown[] =>
  pipe(
    firsts,
    Arr.filter(isDone),
    Arr.map((done) => [done.index, done.value] as const),
    Arr.appendAll(state.done),
    Arr.sortWith(indexOf, Order.Number),
    Arr.map(([, value]) => value),
  );

export const writeAll = Effect.fn("writeAll")(function* writeAll(
  session: Session,
  options: Options,
  jobs: readonly Job[],
) {
  const firsts = yield* Effect.forEach(jobs, firstTry, sequential);
  const pending = pipe(firsts, Arr.filter(isPending));
  yield* announced(pending);
  const now = yield* Clock.currentTimeMillis;
  const state = yield* Ref.make<State>({ done: [], open: pending, unfinished: [] });
  yield* rounds({ session, options, state, deadline: now + APPROVAL_SECONDS * MILLISECONDS });
  const last = yield* Ref.get(state);
  yield* leftOf(last);
  return valuesOf(firsts, last);
});

export const write = Effect.fn("write")(function* write(
  session: Session,
  options: Options,
  job: Job,
) {
  const values = yield* writeAll(session, options, [job]);
  return Arr.head(values);
});
