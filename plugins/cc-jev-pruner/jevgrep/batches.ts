import { Array as Arr } from "effect";

export type Batch<Item> = Arr.NonEmptyReadonlyArray<Item>;

export const batchesWhile = <Item>(
  items: readonly Item[],
  fits: (batch: Batch<Item>, item: Item) => boolean,
): readonly Batch<Item>[] => {
  const batches: Batch<Item>[] = [];
  let pending: readonly Item[] = [];
  for (const item of items) {
    if (Arr.isReadonlyArrayNonEmpty(pending) && !fits(pending, item)) {
      batches.push(pending);
      pending = [];
    }
    pending = [...pending, item];
  }
  if (Arr.isReadonlyArrayNonEmpty(pending)) {
    batches.push(pending);
  }
  return batches;
};
