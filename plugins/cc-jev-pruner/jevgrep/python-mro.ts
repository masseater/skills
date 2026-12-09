import { Array as Arr, Option, pipe } from "effect";

/** @hime5 cc-jev-pruner.jevgrep-python-mro.one */
const ONE = 1;

const mergeHead = (sequences: readonly (readonly string[])[]): Option.Option<string> => {
  const active = pipe(sequences, Arr.filter(Arr.isReadonlyArrayNonEmpty));
  return pipe(
    active,
    Arr.flatMap((sequence) => Option.toArray(Arr.head(sequence))),
    Arr.findFirst(
      (head) =>
        !pipe(
          active,
          Arr.some((sequence) => Arr.contains(Arr.drop(sequence, ONE), head)),
        ),
    ),
  );
};

const withoutHead = (sequence: readonly string[], head: string): readonly string[] => {
  if (Option.contains(Arr.head(sequence), head)) {
    return Arr.drop(sequence, ONE);
  }
  return sequence;
};

const merged = (sequences: readonly (readonly string[])[]): Option.Option<readonly string[]> => {
  let remaining = sequences;
  const result: string[] = [];
  while (pipe(remaining, Arr.some(Arr.isReadonlyArrayNonEmpty))) {
    const head = mergeHead(remaining);
    if (Option.isNone(head)) {
      return Option.none();
    }
    result.push(head.value);
    remaining = pipe(
      remaining,
      Arr.map((sequence) => withoutHead(sequence, head.value)),
    );
  }
  return Option.some(result);
};

export const linearized = (
  bases: ReadonlyMap<string, readonly string[]>,
  key: string,
  seen: ReadonlySet<string>,
): Option.Option<readonly string[]> => {
  if (seen.has(key)) {
    return Option.none();
  }
  const parents = Option.getOrElse(Option.fromUndefinedOr(bases.get(key)), () => []);
  const next = new Set([...seen, key]);
  const parentOrders = pipe(
    parents,
    Arr.map((parent) => linearized(bases, parent, next)),
    Option.all,
  );
  return pipe(
    parentOrders,
    Option.flatMap((orders) => merged([...orders, parents])),
    Option.map(Arr.prepend(key)),
  );
};
