import { Array as Arr, Number as Num, Option, Record as Rec, String as Str, pipe } from "effect";

const DOC_PATH = /(?:^|\/)(?:usecases|references)\/.+\.md$/u;
const EXTENSION = /\.[^.]+$/u;
const SUGGESTION = /^[a-z0-9-]+（[^）]*）: (?<names>.+)$/u;
const NAME_SEPARATOR = /[,、]\s*/u;

export interface LiveCase {
  readonly id: string;
  readonly prompt: string;
  readonly expect: readonly string[];
}

export interface Step {
  readonly tool: string;
  readonly target: string;
  readonly mutates: boolean;
  readonly denied: boolean;
  readonly reads: readonly string[];
}

export interface HookOutput {
  readonly event: string;
  readonly name: string;
  readonly outcome: string;
  readonly text: string;
}

export interface Usage {
  readonly turns: number;
  readonly costUsd: number;
  readonly durationMs: number;
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly cacheReadTokens: number;
}

export interface Trace {
  readonly id: string;
  readonly error: string;
  readonly session: string;
  readonly steps: readonly Step[];
  readonly hooks: readonly HookOutput[];
  readonly reply: string;
  readonly usage: Usage;
}

export interface OtelEvent {
  readonly session: string;
  readonly event: string;
  readonly tool: string;
}

export interface Expectation {
  readonly pattern: string;
  readonly suggested: boolean;
  readonly readAt: Option.Option<number>;
  readonly beforeAction: boolean;
  readonly named: boolean;
}

export interface Score {
  readonly id: string;
  readonly error: string;
  readonly control: boolean;
  readonly expectations: readonly Expectation[];
  readonly docsRead: readonly string[];
  readonly suggestions: readonly string[];
  readonly firstActionAt: Option.Option<number>;
  readonly denied: number;
  readonly hooks: Readonly<Record<string, number>>;
  readonly otelEvents: Readonly<Record<string, number>>;
  readonly otelTools: number;
  readonly streamTools: number;
  readonly batchKinds: Readonly<Record<string, number>>;
  readonly usage: Usage;
}

const countWhere = <Item>(items: readonly Item[], keep: (item: Item) => boolean): number =>
  pipe(items, Arr.filter(keep), Arr.length);

const countsOf = (keys: readonly string[]): Readonly<Record<string, number>> =>
  pipe(
    Arr.groupBy(keys, (key) => key),
    Rec.map((group) => group.length),
  );

const stemOf = (target: string): string =>
  pipe(
    Str.split("/")(target),
    Arr.last,
    Option.getOrElse(() => target),
    Str.replace(EXTENSION, ""),
  );

const expectationOf = (
  trace: Trace,
  firstAction: Option.Option<number>,
  pattern: string,
): Expectation => {
  const matcher = new RegExp(pattern, "u");
  const readAt = Arr.findFirstIndex(trace.steps, (step) =>
    pipe(
      step.reads,
      Arr.some((read) => matcher.test(read)),
    ),
  );
  const stem = pipe(
    readAt,
    Option.flatMap((index) => Arr.get(trace.steps, index)),
    Option.flatMap((step) => Arr.findFirst(step.reads, (read) => matcher.test(read))),
    Option.map(stemOf),
  );
  return {
    pattern,
    suggested: pipe(
      trace.hooks,
      Arr.some((hook) => matcher.test(hook.text)),
    ),
    readAt,
    beforeAction: Option.match(readAt, {
      onNone: () => false,
      onSome: (read) =>
        Option.match(firstAction, { onNone: () => true, onSome: (act) => read < act }),
    }),
    named: Option.exists(stem, (name) => Str.includes(name)(trace.reply)),
  };
};

const namesIn = (line: string): readonly string[] =>
  pipe(
    Option.fromNullishOr(SUGGESTION.exec(line)),
    Option.flatMap((found) => Option.fromUndefinedOr(found.groups)),
    Option.flatMap((groups) => Option.fromUndefinedOr(groups["names"])),
    Option.map((names) => pipe(Str.split(NAME_SEPARATOR)(names), Arr.map(Str.trim))),
    Option.getOrElse((): readonly string[] => []),
  );

const suggestionsOf = (hooks: readonly HookOutput[]): readonly string[] =>
  pipe(
    hooks,
    Arr.flatMap((hook) => Str.split("\n")(hook.text)),
    Arr.flatMap(namesIn),
    Arr.filter(Str.isNonEmpty),
    Arr.dedupe,
  );

export interface Observed {
  readonly otel: readonly OtelEvent[];
  readonly batchKinds: readonly string[];
}

export const score = (liveCase: LiveCase, trace: Trace, observed: Observed): Score => {
  const firstActionAt = Arr.findFirstIndex(trace.steps, (step) => step.mutates);
  const sessionEvents = pipe(
    observed.otel,
    Arr.filter((event) => event.session === trace.session),
  );
  return {
    id: liveCase.id,
    error: trace.error,
    control: Arr.isReadonlyArrayEmpty(liveCase.expect),
    expectations: pipe(
      liveCase.expect,
      Arr.map((pattern) => expectationOf(trace, firstActionAt, pattern)),
    ),
    docsRead: pipe(
      trace.steps,
      Arr.flatMap((step) => step.reads),
      Arr.filter((read) => DOC_PATH.test(read)),
      Arr.dedupe,
    ),
    suggestions: suggestionsOf(trace.hooks),
    firstActionAt,
    denied: countWhere(trace.steps, (step) => step.denied),
    hooks: countsOf(
      pipe(
        trace.hooks,
        Arr.map((hook) => `${hook.event}:${hook.outcome}`),
      ),
    ),
    otelEvents: countsOf(
      pipe(
        sessionEvents,
        Arr.map((event) => event.event),
      ),
    ),
    otelTools: countWhere(sessionEvents, (event) => Str.isNonEmpty(event.tool)),
    streamTools: Arr.length(trace.steps),
    batchKinds: countsOf(observed.batchKinds),
    usage: trace.usage,
  };
};

export interface Tally {
  readonly cases: number;
  readonly expected: number;
  readonly suggested: number;
  readonly read: number;
  readonly beforeAction: number;
  readonly named: number;
  readonly controlsWithDocs: number;
  readonly controlsSuggested: number;
  readonly costUsd: number;
}

export const tally = (scores: readonly Score[]): Tally => {
  const expectations = pipe(
    scores,
    Arr.flatMap((each) => each.expectations),
  );
  return {
    cases: scores.length,
    expected: expectations.length,
    suggested: countWhere(expectations, (each) => each.suggested),
    read: countWhere(expectations, (each) => Option.isSome(each.readAt)),
    beforeAction: countWhere(expectations, (each) => each.beforeAction),
    named: countWhere(expectations, (each) => each.named),
    controlsWithDocs: countWhere(
      scores,
      (each) => each.control && Arr.isReadonlyArrayNonEmpty(each.docsRead),
    ),
    controlsSuggested: countWhere(
      scores,
      (each) => each.control && Arr.isReadonlyArrayNonEmpty(each.suggestions),
    ),
    costUsd: Num.sumAll(
      pipe(
        scores,
        Arr.map((each) => each.usage.costUsd),
      ),
    ),
  };
};
