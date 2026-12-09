import { Array as Arr, Option, Order, Predicate, Record as Rec, Schema, pipe } from "effect";

/** @hime5 cross-similar-code.similar-code-report.truncation */
const TRUNCATION = "token-truncation";
/** @hime5 cross-similar-code.similar-code-report.missing */
const MISSING = "missing";
/** @hime5 cross-similar-code.similar-code-report.complete */
const COMPLETE = "complete";
/** @hime5 cross-similar-code.similar-code-report.none */
const NONE = 0;

/** @hime5 cross-similar-code.similar-code-report.side */
export interface Side {
  readonly path: string;
  readonly name: string;
  readonly startLine: number;
  readonly endLine: number;
}

/** @hime5 cross-similar-code.similar-code-report.pair */
export interface Pair {
  readonly similarity: number;
  readonly left: Side;
  readonly right: Side;
}

/** @hime5 cross-similar-code.similar-code-report.completion */
export interface Completion {
  readonly capped: boolean;
  readonly embedded: boolean;
  readonly compared: boolean;
  readonly reasons: readonly string[];
  readonly extracted: number;
  readonly limit: number;
}

/** @hime5 cross-similar-code.similar-code-report.phase */
const Phase = Schema.Struct({
  phase: Schema.String,
  status: Schema.optional(Schema.String),
  processed: Schema.optional(Schema.Finite),
  total: Schema.optional(Schema.Finite),
});

/** @hime5 cross-similar-code.similar-code-report.skip */
const Skip = Schema.Struct({
  phase: Schema.optional(Schema.Unknown),
  reason: Schema.optional(Schema.Unknown),
});

/** @hime5 cross-similar-code.similar-code-report.unknown-list */
const UnknownList = Schema.Array(Schema.Unknown);

/** @hime5 cross-similar-code.similar-code-report.limits */
const Limits = Schema.Struct({ max_functions: Schema.Finite });

/** @hime5 cross-similar-code.similar-code-report.completion-holder */
const CompletionHolder = Schema.Struct({
  completion: Schema.Struct({
    phases: Schema.optional(UnknownList),
    limits: Schema.optional(Schema.Unknown),
    skips: Schema.optional(UnknownList),
  }),
});

/** @hime5 cross-similar-code.similar-code-report.side-schema */
const SideSchema = Schema.Struct({
  path: Schema.String,
  name: Schema.String,
  start_line: Schema.optional(Schema.Finite),
  end_line: Schema.optional(Schema.Finite),
});

/** @hime5 cross-similar-code.similar-code-report.candidate */
const Candidate = Schema.Struct({
  similarity: Schema.optional(Schema.Finite),
  left: SideSchema,
  right: SideSchema,
});

/** @hime5 cross-similar-code.similar-code-report.candidates-holder */
const CandidatesHolder = Schema.Struct({ candidates: Schema.Array(Schema.Unknown) });

const decodePhase = Schema.decodeUnknownOption(Phase);
const decodeSkip = Schema.decodeUnknownOption(Skip);
const decodeLimits = Schema.decodeUnknownOption(Limits);
const decodeCompletion = Schema.decodeUnknownOption(CompletionHolder);
const decodeCandidate = Schema.decodeUnknownOption(Candidate);
const decodeCandidates = Schema.decodeUnknownOption(CandidatesHolder);

type PhaseRecord = typeof Phase.Type;

/** @hime5 cross-similar-code.similar-code-report.read */
interface Read {
  readonly phases: readonly PhaseRecord[];
  readonly skips: readonly (typeof Skip.Type)[];
  readonly limit: number;
}

const readOf = (report: unknown): Read =>
  Option.match(decodeCompletion(report), {
    onNone: (): Read => ({ phases: [], skips: [], limit: NONE }),
    onSome: ({ completion }): Read => ({
      phases: pipe(
        completion.phases ?? [],
        Arr.map((phase) => decodePhase(phase)),
        Arr.getSomes,
      ),
      skips: pipe(
        completion.skips ?? [],
        Arr.map((skip) => decodeSkip(skip)),
        Arr.getSomes,
      ),
      limit: pipe(
        decodeLimits(completion.limits),
        Option.match({ onNone: () => NONE, onSome: (limits) => limits.max_functions }),
      ),
    }),
  });

const phaseOf = (read: Read, name: string): Option.Option<PhaseRecord> =>
  pipe(
    read.phases,
    Arr.findFirst((phase) => phase.phase === name),
  );

const statusOf = (read: Read, name: string): string =>
  pipe(
    phaseOf(read, name),
    Option.flatMap(({ status }) => Option.fromUndefinedOr(status)),
    Option.getOrElse(() => MISSING),
  );

const embeddedWhole = (read: Read): boolean =>
  Option.exists(
    phaseOf(read, "embedding"),
    ({ processed, total }) =>
      Predicate.isNotUndefined(total) &&
      processed === total &&
      pipe(
        read.skips,
        Arr.filter((skip) => skip.phase === "embedding"),
        Arr.every((skip) => skip.reason === TRUNCATION),
      ),
  );

const extractedOf = (read: Read): number =>
  pipe(
    phaseOf(read, "extraction"),
    Option.flatMap(({ processed }) => Option.fromUndefinedOr(processed)),
    Option.getOrElse(() => NONE),
  );

export const readCompletion = (report: unknown): Completion => {
  const read = readOf(report);
  const extracted = extractedOf(read);
  const embedded = statusOf(read, "embedding") === COMPLETE || embeddedWhole(read);
  const compared = statusOf(read, "comparison") === COMPLETE;
  const unfinished = [
    ...pipe(
      ["embedding"],
      Arr.filter(() => !embedded),
    ),
    ...pipe(
      ["comparison"],
      Arr.filter(() => !compared),
    ),
  ];
  return {
    capped: read.limit > NONE && extracted >= read.limit,
    embedded,
    compared,
    reasons: pipe(
      unfinished,
      Arr.map((name) => `${name} ${statusOf(read, name)}`),
    ),
    extracted,
    limit: read.limit,
  };
};

const sideOf = (side: typeof SideSchema.Type): Side => ({
  path: side.path,
  name: side.name,
  startLine: side.start_line ?? NONE,
  endLine: side.end_line ?? NONE,
});

export const readPairs = (report: unknown): readonly Pair[] =>
  pipe(
    decodeCandidates(report),
    Option.map(({ candidates }) => candidates),
    Option.getOrElse((): readonly unknown[] => []),
    Arr.map((candidate) => decodeCandidate(candidate)),
    Arr.getSomes,
    Arr.map((candidate): Pair => ({
      similarity: candidate.similarity ?? NONE,
      left: sideOf(candidate.left),
      right: sideOf(candidate.right),
    })),
  );

const keyOf = (pair: Pair): string =>
  pipe(
    [pair.left, pair.right],
    Arr.map((side) => `${side.path}:${side.startLine}`),
    Arr.sortBy(Order.String),
    Arr.join("|"),
  );

export const uniquePairs = (pairs: readonly Pair[]): readonly Pair[] =>
  pipe(
    Arr.groupBy(pairs, (pair) => keyOf(pair)),
    Rec.values,
    Arr.map((group) => Arr.headNonEmpty(group)),
  );

const bySimilarity = Order.mapInput(Order.flip(Order.Number), (pair: Pair) => pair.similarity);

export const strongestFirst = (pairs: readonly Pair[]): readonly Pair[] =>
  pipe(uniquePairs(pairs), Arr.sortBy(bySimilarity));
