import { Array as Arr, Option, pipe } from "./vendor/effect.js";

export const foldLeft = <Item, State>(
  items: readonly Item[],
  initial: State,
  step: (state: State, item: Item) => State,
): State =>
  pipe(
    items,
    Arr.scan(initial, (state: State, item: Item) => step(state, item)),
    Arr.last,
    Option.getOrElse(() => initial),
  );
