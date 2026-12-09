import { Array as Arr, Option, Record as Rec, String as Str, pipe } from "effect";

/** @hime5 cogload.skill-reach.live-score.doc-path */
const DOC_PATH = /(?:^|\/)(?:usecases|references)\/.+\.md$/u;
/** @hime5 cogload.skill-reach.live-score.extension */
const EXTENSION = /\.[^.]+$/u;
/** @hime5 cogload.skill-reach.live-score.suggestion */
const SUGGESTION = /^[a-z0-9-]+（[^）]*）: (?<names>.+)$/u;
/** @hime5 cogload.skill-reach.live-score.name-separator */
const NAME_SEPARATOR = /[,、]\s*/u;

/** @hime5 cogload.skill-reach.live-score.live-case */
export interface LiveCase {
  readonly id: string;
  readonly prompt: string;
  readonly expect: readonly string[];
}

/** @hime5 cogload.skill-reach.live-score.step */
export interface Step {
  readonly tool: string;
  readonly target: string;
  readonly mutates: boolean;
  readonly denied: boolean;
  readonly reads: readonly string[];
}

/** @hime5 cogload.skill-reach.live-score.hook-output */
export interface HookOutput {
  readonly event: string;
  readonly name: string;
  readonly outcome: string;
  readonly text: string;
}

/** @hime5 cogload.skill-reach.live-score.usage */
export interface Usage {
  readonly turns: number;
  readonly costUsd: number;
  readonly durationMs: number;
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly cacheReadTokens: number;
}

/** @hime5 cogload.skill-reach.live-score.trace */
export interface Trace {
  readonly id: string;
  readonly error: string;
  readonly session: string;
  readonly steps: readonly Step[];
  readonly hooks: readonly HookOutput[];
  readonly reply: string;
  readonly usage: Usage;
}

/** @hime5 cogload.skill-reach.live-score.expectation */
export interface Expectation {
  readonly pattern: string;
  readonly suggested: boolean;
  readonly readAt: Option.Option<number>;
  readonly beforeAction: boolean;
  readonly named: boolean;
}

/** @hime5 cogload.skill-reach.live-score.score */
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
  readonly usage: Usage;
}

const countWhere = <Item>(items: readonly Item[], keep: (item: Item) => boolean): number =>
  pipe(items, Arr.filter(keep), Arr.length);

const countsOf = (keys: readonly string[]): Readonly<Record<string, number>> =>
  pipe(
    Arr.groupBy(keys, (key) => key),
    Rec.map((group) => group.length),
  );

export const stemOf = (target: string): string =>
  pipe(
    Str.split("/")(target),
    Arr.last,
    Option.getOrElse(() => target),
    Str.replace(EXTENSION, ""),
  );

/** @hime5 cogload.skill-reach.live-score.titles */
export type Titles = ReadonlyMap<string, string>;

const namesOf = (stem: string, titles: Titles): readonly string[] =>
  pipe(Option.fromUndefinedOr(titles.get(stem)), Option.toArray, Arr.prepend(stem));

/** @hime5 cogload.skill-reach.live-score.observed */
interface Observed {
  readonly trace: Trace;
  readonly firstAction: Option.Option<number>;
  readonly titles: Titles;
}

const expectationOf = ({ trace, firstAction, titles }: Observed, pattern: string): Expectation => {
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
    named: Option.exists(stem, (found) =>
      Arr.some(namesOf(found, titles), (name) => Str.includes(name)(trace.reply)),
    ),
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

export const score = (liveCase: LiveCase, trace: Trace, titles: Titles): Score => {
  const firstActionAt = Arr.findFirstIndex(trace.steps, (step) => step.mutates);
  return {
    id: liveCase.id,
    error: trace.error,
    control: Arr.isReadonlyArrayEmpty(liveCase.expect),
    expectations: pipe(
      liveCase.expect,
      Arr.map((pattern) => expectationOf({ trace, firstAction: firstActionAt, titles }, pattern)),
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
    usage: trace.usage,
  };
};
