import {
  Array as Arr,
  Clock,
  Effect,
  FileSystem,
  Option,
  Path,
  Record as Rec,
  Ref,
  Schema,
  pipe,
} from "effect";

import { choose } from "#hooks/index.ts";
import type { Answers } from "#jevgrep/provider-reply.ts";
import type { Tally } from "#jevgrep/types.ts";

/** @hime5 cc-jev-pruner.jevgrep-cache.schema-version */
const SCHEMA_VERSION = 1;
/** @hime5 cc-jev-pruner.jevgrep-cache.day-ms */
const DAY_MS = 86_400_000;
/** @hime5 cc-jev-pruner.jevgrep-cache.ttl-days */
const TTL_DAYS = 7;
/** @hime5 cc-jev-pruner.jevgrep-cache.ttl-ms */
const TTL_MS = DAY_MS * TTL_DAYS;
/** @hime5 cc-jev-pruner.jevgrep-cache.max-entry-bytes */
const MAX_ENTRY_BYTES = 1_048_576;
/** @hime5 cc-jev-pruner.jevgrep-cache.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.jevgrep-cache.one */
const ONE = 1;

/** @hime5 cc-jev-pruner.jevgrep-cache.cache */
export interface Cache {
  readonly get: (key: string) => Effect.Effect<Option.Option<Answers>>;
  readonly put: (key: string, answers: Answers) => Effect.Effect<void>;
  readonly issues: Effect.Effect<readonly Tally[]>;
}

/** @hime5 cc-jev-pruner.jevgrep-cache.entry */
const Entry = Schema.Struct({
  schema: Schema.Literal(SCHEMA_VERSION),
  createdAt: Schema.Finite,
  answers: Schema.Record(Schema.String, Schema.Finite),
});

/** @hime5 cc-jev-pruner.jevgrep-cache.entry-json */
const EntryJson = Schema.fromJsonString(Entry);
const decodeEntry = Schema.decodeUnknownOption(EntryJson);
const encodeEntry = Schema.encodeOption(EntryJson);

/** @hime5 cc-jev-pruner.jevgrep-cache.issues */
type Issues = Ref.Ref<Readonly<Record<string, number>>>;

const warned = (issues: Issues, kind: string): Effect.Effect<void> =>
  Ref.update(issues, (counts) => ({
    ...counts,
    [kind]: Option.getOrElse(Rec.get(counts, kind), () => NONE) + ONE,
  }));

/** @hime5 cc-jev-pruner.jevgrep-cache.store */
interface Store {
  readonly fs: FileSystem.FileSystem;
  readonly entries: string;
  readonly issues: Issues;
  readonly path: Path.Path;
}

const fileOf = (store: Store, key: string): string => store.path.join(store.entries, `${key}.json`);

const freshAnswers = (text: string, now: number): Option.Option<Answers> =>
  pipe(
    decodeEntry(text),
    Option.filter((entry) => now - entry.createdAt <= TTL_MS),
    Option.map((entry) => entry.answers),
  );

const readEntry = Effect.fn("readEntry")(function* readEntry(store: Store, key: string) {
  const file = fileOf(store, key);
  const info = yield* store.fs.stat(file);
  if (info.type !== "File" || Number(info.size) > MAX_ENTRY_BYTES) {
    yield* warned(store.issues, "cache_corrupt");
    return Option.none<Answers>();
  }
  const text = yield* store.fs.readFileString(file);
  const now = yield* Clock.currentTimeMillis;
  const corrupt = Option.isNone(decodeEntry(text));
  yield* choose(corrupt, warned(store.issues, "cache_corrupt"), Effect.void);
  return freshAnswers(text, now);
});

const writeEntry = Effect.fn("writeEntry")(function* writeEntry(
  store: Store,
  key: string,
  answers: Answers,
) {
  const createdAt = yield* Clock.currentTimeMillis;
  const text = encodeEntry({ schema: SCHEMA_VERSION, createdAt, answers });
  if (Option.isNone(text)) {
    return;
  }
  const file = fileOf(store, key);
  const pending = `${file}.${String(createdAt)}.pending`;
  yield* store.fs.writeFileString(pending, text.value);
  yield* store.fs.rename(pending, file);
});

const pruneExpired = Effect.fn("pruneExpired")(function* pruneExpired(store: Store) {
  const names = yield* store.fs.readDirectory(store.entries);
  const now = yield* Clock.currentTimeMillis;
  yield* Effect.forEach(
    names,
    (name) => {
      const file = store.path.join(store.entries, name);
      return store.fs.stat(file).pipe(
        Effect.flatMap((info) =>
          pipe(
            info.mtime,
            Option.filter((modified) => now - modified.getTime() > TTL_MS),
            Option.match({
              onNone: () => Effect.void,
              onSome: () => store.fs.remove(file),
            }),
          ),
        ),
        Effect.ignore,
      );
    },
    { concurrency: 1, discard: true },
  );
});

const tallies = (counts: Readonly<Record<string, number>>): readonly Tally[] =>
  pipe(
    Rec.toEntries(counts),
    Arr.map(([kind, count]) => ({ kind, count })),
  );

/** @internal */
export const makeCache = Effect.fn("makeCache")(function* makeCache(directory: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const issues: Issues = yield* Ref.make<Readonly<Record<string, number>>>({});
  const entries = path.join(directory, "entries");
  const ready = yield* fs.makeDirectory(entries, { recursive: true }).pipe(
    Effect.as(true),
    Effect.orElseSucceed(() => false),
  );
  const store: Store = { fs, entries, issues, path };
  yield* choose(
    ready,
    pruneExpired(store).pipe(Effect.ignore),
    warned(issues, "cache_unavailable"),
  );
  return {
    get: (key: string): Effect.Effect<Option.Option<Answers>> =>
      readEntry(store, key).pipe(Effect.orElseSucceed(() => Option.none<Answers>())),
    put: (key: string, answers: Answers): Effect.Effect<void> =>
      writeEntry(store, key, answers).pipe(
        Effect.catchTag("PlatformError", () => warned(issues, "cache_unavailable")),
      ),
    issues: issues.pipe(Ref.get, Effect.map(tallies)),
  } satisfies Cache;
});
