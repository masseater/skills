import { Array as Arr, Option, String as Str, pipe } from "effect";

export const reportOf = (failed: readonly string[], heading: string): Option.Option<string> =>
  pipe(
    Option.liftPredicate(failed, Arr.isReadonlyArrayNonEmpty),
    Option.map((lines) => Arr.join([heading, ...lines], "\n")),
    Option.map(Str.trimStart),
  );
