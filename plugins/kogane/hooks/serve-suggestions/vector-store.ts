import type { EffectDrizzleQueryError } from "drizzle-orm/effect-core";
import { make } from "drizzle-orm/effect-sqlite-node";
import { migrate } from "drizzle-orm/effect-sqlite-node/migrator";
import { Array as Arr, Effect, MutableHashMap, Option, pipe } from "effect";

import type { Embedder, Vector } from "#hooks/embedder.ts";
import type { EmbeddingFailed } from "#hooks/embedding-failed.ts";
import { VectorsUnsaved } from "#hooks/vectors-unsaved.ts";
import type { Kind, Workspace } from "#hooks/workspace/index.ts";

import type { Candidate } from "./rank.ts";
import { vectors as vectorTable } from "./vector-table.ts";

/** @hime5 kogane.hooks-serve-suggestions-vector-store.located */
export interface Located {
  readonly root: string;
  readonly workspace: Workspace;
}

/** @hime5 kogane.hooks-serve-suggestions-vector-store.vector-store */
export interface VectorStore {
  readonly embedMissing: (
    candidates: readonly Located[],
  ) => Effect.Effect<void, EmbeddingFailed | VectorsUnsaved>;
  readonly vectorsOf: (candidates: readonly Located[]) => readonly Candidate<Located>[];
}

/** @hime5 kogane.hooks-serve-suggestions-vector-store.batch */
const BATCH = 8;

/** @hime5 kogane.hooks-serve-suggestions-vector-store.migrations-folder */
const MIGRATIONS_FOLDER = new URL("../../drizzle", import.meta.url).pathname;

const bytesOf = (vector: Vector): Buffer => Buffer.from(Float64Array.from(vector).buffer);

const vectorFrom = (bytes: Uint8Array): Vector => [
  ...new Float64Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)),
];

const unsaved = (cause: unknown): VectorsUnsaved => VectorsUnsaved.make({ cause });

const titles: Readonly<Record<Kind, (workspace: Workspace) => string>> = {
  workspace: ({ directory }) => directory,
  dependency: ({ name }) => name,
};

const documentOf = ({ workspace }: Located): Readonly<{ title: string; text: string }> => ({
  title: titles[workspace.kind](workspace),
  text: workspace.description,
});

const opened = Effect.fn("opened")(function* opened() {
  const db = yield* make({});
  yield* migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
  const rows = yield* db.select().from(vectorTable);
  const saved = pipe(
    rows,
    Arr.map(({ key, vector }) => [key, vectorFrom(vector)] as const),
  );
  return { db, vectors: MutableHashMap.fromIterable(saved) };
}, Effect.mapError(unsaved));

/** @internal */
export const vectorStore = Effect.fn("vectorStore")(function* vectorStore(
  embedder: Embedder["Service"],
) {
  const { db, vectors } = yield* opened();
  const keyOf = (candidate: Located): string => embedder.keyOf(documentOf(candidate));
  const isMissing = (candidate: Located): boolean => !MutableHashMap.has(vectors, keyOf(candidate));
  const save = ([candidate, vector]: readonly [Located, Vector]): Effect.Effect<
    unknown,
    EffectDrizzleQueryError
  > =>
    db
      .insert(vectorTable)
      .values({ key: keyOf(candidate), vector: bytesOf(vector) })
      .onConflictDoUpdate({ target: vectorTable.key, set: { vector: bytesOf(vector) } });
  const embedMissing = Effect.fn("embedMissing")(function* embedMissing(
    candidates: readonly Located[],
  ) {
    const missing = pipe(
      candidates,
      Arr.filter(isMissing),
      Arr.dedupeWith((left, right) => keyOf(left) === keyOf(right)),
    );
    for (const batch of Arr.chunksOf(missing, BATCH)) {
      const embedded = yield* embedder.embedDocuments(pipe(batch, Arr.map(documentOf)));
      const pairs = Arr.zip(batch, embedded);
      const saveAll = Effect.forEach(pairs, save, { concurrency: 1 });
      yield* db.transaction(() => saveAll).pipe(Effect.mapError(unsaved));
      for (const [candidate, vector] of pairs) {
        MutableHashMap.set(vectors, keyOf(candidate), vector);
      }
    }
  });
  const vectorOf = (candidate: Located): readonly Candidate<Located>[] =>
    pipe(
      MutableHashMap.get(vectors, keyOf(candidate)),
      Option.map((vector) => ({ item: candidate, vector })),
      Option.toArray,
    );
  const store: VectorStore = {
    embedMissing,
    vectorsOf: (candidates) => pipe(candidates, Arr.flatMap(vectorOf)),
  };
  return store;
});
