import { Array as Arr, Effect, Option, Order, String as Str, pipe } from "effect";

/** @hime5 cross-similar-code.similar-code-units.source-extensions */
const SOURCE_EXTENSIONS: ReadonlySet<string> = new Set([
  ".js",
  ".jsx",
  ".ts",
  ".tsx",
  ".mjs",
  ".mts",
  ".cjs",
  ".cts",
  ".vue",
  ".svelte",
  ".astro",
]);
/** @hime5 cross-similar-code.similar-code-units.warm-functions */
const WARM_FUNCTIONS = 300;
/** @hime5 cross-similar-code.similar-code-units.pair */
const PAIR = 2;
/** @hime5 cross-similar-code.similar-code-units.next */
const NEXT = 1;
/** @hime5 cross-similar-code.similar-code-units.start */
const START = 0;
/** @hime5 cross-similar-code.similar-code-units.separator */
const SEPARATOR = "/";
/** @hime5 cross-similar-code.similar-code-units.empty */
const EMPTY = "";
/** @hime5 cross-similar-code.similar-code-units.extension-dot */
const EXTENSION_DOT = ".";

/** @hime5 cross-similar-code.similar-code-units.unit */
export interface Unit {
  readonly repo: string;
  readonly dir: string;
  readonly shallow: boolean;
  readonly files: readonly string[];
}

/** @hime5 cross-similar-code.similar-code-units.plan */
export interface Plan {
  readonly roots: readonly (readonly Unit[])[];
  readonly unresolved: readonly (readonly Unit[])[];
}

const EMPTY_PLAN: Plan = { roots: [], unresolved: [] };

const extensionOf = (file: string): string => {
  const name = Option.getOrElse(Arr.last(Str.split(file, SEPARATOR)), () => EMPTY);
  return pipe(
    Str.lastIndexOf(EXTENSION_DOT)(name),
    Option.filter((dot) => dot > START),
    Option.map((dot) => Str.slice(dot)(name)),
    Option.getOrElse(() => EMPTY),
  );
};

export const sourceFiles = (listing: string): readonly string[] =>
  pipe(
    Str.split(listing, "\0"),
    Arr.filter((file) => SOURCE_EXTENSIONS.has(extensionOf(file))),
    Arr.sortBy(Order.String),
  );

const relativeOf = (unit: Unit, file: string): string => {
  if (Str.isEmpty(unit.dir)) {
    return file;
  }
  return Str.slice(unit.dir.length + NEXT)(file);
};

const headOf = (unit: Unit, file: string): Option.Option<string> => {
  const rest = relativeOf(unit, file);
  return pipe(
    Str.indexOf(SEPARATOR)(rest),
    Option.map((slash) => Str.slice(START, slash)(rest)),
  );
};

const childDir = (unit: Unit, head: string): string => {
  if (Str.isEmpty(unit.dir)) {
    return head;
  }
  return `${unit.dir}${SEPARATOR}${head}`;
};

const childOf = (unit: Unit, head: string): Unit => ({
  repo: unit.repo,
  dir: childDir(unit, head),
  shallow: false,
  files: pipe(
    unit.files,
    Arr.filter((file) => Option.contains(headOf(unit, file), head)),
  ),
});

export const split = (unit: Unit): readonly Unit[] => {
  const heads = pipe(
    unit.files,
    Arr.map((file) => headOf(unit, file)),
    Arr.getSomes,
    Arr.dedupe,
  );
  const children = pipe(
    heads,
    Arr.map((head) => childOf(unit, head)),
  );
  const loose = pipe(
    unit.files,
    Arr.filter((file) => Option.isNone(headOf(unit, file))),
  );
  if (Arr.isReadonlyArrayEmpty(loose)) {
    return children;
  }
  return [...children, { ...unit, shallow: true, files: loose }];
};

export const splittable = (unit: Unit): boolean =>
  !unit.shallow &&
  pipe(
    unit.files,
    Arr.some((file) => Option.isSome(headOf(unit, file))),
  );

const byFiles = Order.mapInput(Order.flip(Order.Number), (unit: Unit) => unit.files.length);

export const largest = (units: readonly Unit[]): Option.Option<Unit> =>
  pipe(units, Arr.sortBy(byFiles), Arr.head);

export const unitName = (unit: Unit): string => {
  const where = pipe([unit.repo, unit.dir], Arr.filter(Str.isNonEmpty), Arr.join(SEPARATOR));
  if (unit.shallow) {
    return `${where} (top files)`;
  }
  return where;
};

export const warmTargets = <Failure, Needs>(
  unit: Unit,
  countOf: (unit: Unit) => Effect.Effect<number, Failure, Needs>,
): Effect.Effect<readonly Unit[], Failure, Needs> =>
  Effect.gen(function* warmTargetsOf() {
    const count = yield* countOf(unit);
    if (count <= WARM_FUNCTIONS || !splittable(unit)) {
      return [unit];
    }
    const parts = yield* Effect.all(
      pipe(
        split(unit),
        Arr.map((child) => warmTargets(child, countOf)),
      ),
      { concurrency: 1 },
    );
    return Arr.flatten(parts);
  });

const merged = (plans: readonly Plan[]): Plan => ({
  roots: pipe(
    plans,
    Arr.flatMap(({ roots }) => roots),
  ),
  unresolved: pipe(
    plans,
    Arr.flatMap(({ unresolved }) => unresolved),
  ),
});

const pairsOf = (units: readonly Unit[]): readonly (readonly Unit[])[] =>
  pipe(
    units,
    Arr.flatMap((left, index) =>
      pipe(
        Arr.drop(units, index + NEXT),
        Arr.map((right) => [left, right]),
      ),
    ),
  );

export type Capped<Failure, Needs> = (
  units: readonly Unit[],
) => Effect.Effect<boolean, Failure, Needs>;

export const plan = <Failure, Needs>(
  units: readonly Unit[],
  capped: Capped<Failure, Needs>,
): Effect.Effect<Plan, Failure, Needs> => {
  const pairwise = Effect.suspend(() =>
    Effect.all(
      pipe(
        pairsOf(units),
        Arr.map((pair) => plan(pair, capped)),
      ),
      { concurrency: 1 },
    ),
  ).pipe(Effect.map(merged));
  const splitting = Effect.suspend(() =>
    Option.match(pipe(largest(units), Option.filter(splittable)), {
      onNone: () => Effect.succeed<Plan>({ roots: [], unresolved: [units] }),
      onSome: (biggest) =>
        plan(
          [
            ...split(biggest),
            ...pipe(
              units,
              Arr.filter((unit) => unit !== biggest),
            ),
          ],
          capped,
        ),
    }),
  );
  return Effect.gen(function* planOf() {
    if (Arr.isReadonlyArrayEmpty(units)) {
      return EMPTY_PLAN;
    }
    const isCapped = yield* capped(units);
    if (!isCapped) {
      return { roots: [units], unresolved: [] };
    }
    if (units.length > PAIR) {
      return yield* pairwise;
    }
    return yield* splitting;
  });
};
