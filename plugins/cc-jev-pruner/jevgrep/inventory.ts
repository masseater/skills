import {
  Array as Arr,
  Effect,
  Number as Num,
  Option,
  Order,
  Record as Rec,
  String as Str,
  pipe,
} from "effect";

import { choose, foldLeft } from "#hooks/index.ts";
import type { DirectoryEntry, DirectoryPage, Reader } from "#jevgrep/filesystem.ts";
import type { Status, Tally } from "#jevgrep/types.ts";

/** @hime5 cc-jev-pruner.jevgrep-inventory.max-entries */
const MAX_ENTRIES = 100_000;
/** @hime5 cc-jev-pruner.jevgrep-inventory.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.jevgrep-inventory.one */
const ONE = 1;

/** @hime5 cc-jev-pruner.jevgrep-inventory.directory-tally */
export interface DirectoryTally {
  readonly path: string;
  readonly files: number;
  readonly bytes: number;
}

/** @hime5 cc-jev-pruner.jevgrep-inventory.inventory */
export interface Inventory {
  readonly status: Exclude<Status, "interrupted">;
  readonly files: number;
  readonly bytes: number;
  readonly directories: readonly DirectoryTally[];
  readonly excluded: Readonly<Record<string, number>>;
  readonly issues: readonly Tally[];
}

/** @hime5 cc-jev-pruner.jevgrep-inventory.counts */
type Counts = Readonly<Record<string, number>>;

/** @hime5 cc-jev-pruner.jevgrep-inventory.walk */
interface Walk {
  readonly pending: readonly string[];
  readonly seen: number;
  readonly groups: Readonly<Record<string, DirectoryTally>>;
  readonly excluded: Counts;
  readonly issues: Counts;
  readonly limited: boolean;
}

const added = (counts: Counts, key: string, amount: number): Counts => ({
  ...counts,
  [key]: Option.getOrElse(Rec.get(counts, key), () => NONE) + amount,
});

const topOf = (path: string): string =>
  pipe(
    Str.split("/")(path),
    Arr.head,
    Option.filter(() => Str.includes("/")(path)),
    Option.getOrElse(() => "."),
  );

const grouped = (
  groups: Walk["groups"],
  entry: DirectoryEntry,
): Readonly<Record<string, DirectoryTally>> => {
  const top = topOf(entry.path);
  const before = Option.getOrElse(Rec.get(groups, top), () => ({
    path: top,
    files: NONE,
    bytes: NONE,
  }));
  return {
    ...groups,
    [top]: { path: top, files: before.files + ONE, bytes: before.bytes + entry.bytes },
  };
};

const counted = (walk: Walk, entry: DirectoryEntry): Walk => {
  if (walk.limited) {
    return walk;
  }
  if (walk.seen + ONE > MAX_ENTRIES) {
    return { ...walk, limited: true, issues: added(walk.issues, "resource_limit", ONE) };
  }
  const seen = walk.seen + ONE;
  if (entry.directory) {
    return { ...walk, seen, pending: [...walk.pending, entry.path] };
  }
  return { ...walk, seen, groups: grouped(walk.groups, entry) };
};

const absorbed = (walk: Walk, page: DirectoryPage): Walk => {
  const issues = foldLeft(page.issues, walk.issues, (counts, kind) => added(counts, kind, ONE));
  const excluded = foldLeft(Rec.toEntries(page.excluded), walk.excluded, (counts, [key, value]) =>
    added(counts, key, value),
  );
  return foldLeft(page.entries, { ...walk, issues, excluded }, counted);
};

const byBytes: Order.Order<DirectoryTally> = Order.combineAll([
  Order.mapInput(Order.flip(Order.Number), (group: DirectoryTally) => group.bytes),
  Order.mapInput(Order.String, (group: DirectoryTally) => group.path),
]);

const summary = (walk: Walk): Inventory => {
  const directories = pipe(Rec.values(walk.groups), Arr.sortBy(byBytes));
  return {
    status: choose<Inventory["status"]>(Rec.isEmptyRecord(walk.issues), "complete", "incomplete"),
    files: pipe(
      directories,
      Arr.map((group) => group.files),
      Num.sumAll,
    ),
    bytes: pipe(
      directories,
      Arr.map((group) => group.bytes),
      Num.sumAll,
    ),
    directories,
    excluded: walk.excluded,
    issues: pipe(
      Rec.toEntries(walk.issues),
      Arr.map(([kind, count]) => ({ kind, count })),
    ),
  };
};

export const inventory = Effect.fn("inventory")(function* inventory(reader: Reader) {
  let walk: Walk = {
    pending: [""],
    seen: NONE,
    groups: {},
    excluded: {},
    issues: {},
    limited: false,
  };
  for (let next = NONE; next < walk.pending.length && !walk.limited; next += ONE) {
    const directory = Option.getOrElse(Arr.get(walk.pending, next), () => "");
    const page = yield* reader.listDirectory(directory);
    walk = absorbed(walk, page);
  }
  return summary(walk);
});
