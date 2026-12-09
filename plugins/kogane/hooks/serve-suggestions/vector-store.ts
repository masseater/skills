import { Array as Arr, Effect, MutableHashMap, Option, Schema, pipe } from "effect";
import { SqlClient } from "effect/sql/SqlClient";
import type { SqlError } from "effect/sql/SqlError";

import type { Embedder, Vector } from "#hooks/embedder.ts";
import type { EmbeddingFailed } from "#hooks/embedding-failed.ts";
import { VectorsUnsaved } from "#hooks/vectors-unsaved.ts";
import type { Kind, Workspace } from "#hooks/workspace/index.ts";

import type { Candidate } from "./rank.ts";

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

/** @hime5 kogane.hooks-serve-suggestions-vector-store.row */
const Row = Schema.Struct({ key: Schema.String, vector: Schema.Uint8Array });

const decodeRows = Schema.decodeUnknownEffect(Schema.Array(Row));

const bytesOf = (vector: Vector): Uint8Array => new Uint8Array(Float64Array.from(vector).buffer);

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
  const sql = yield* SqlClient;
  yield* sql`CREATE TABLE IF NOT EXISTS vectors (key TEXT PRIMARY KEY, vector BLOB NOT NULL) STRICT`;
  const rows = yield* sql`SELECT key, vector FROM vectors`.pipe(Effect.flatMap(decodeRows));
  const saved = pipe(
    rows,
    Arr.map(({ key, vector }) => [key, vectorFrom(vector)] as const),
  );
  return { sql, vectors: MutableHashMap.fromIterable(saved) };
}, Effect.mapError(unsaved));

/** @internal */
export const vectorStore = Effect.fn("vectorStore")(function* vectorStore(
  embedder: Embedder["Service"],
) {
  const { sql, vectors } = yield* opened();
  const keyOf = (candidate: Located): string => embedder.keyOf(documentOf(candidate));
  const isMissing = (candidate: Located): boolean => !MutableHashMap.has(vectors, keyOf(candidate));
  const save = ([candidate, vector]: readonly [Located, Vector]): Effect.Effect<
    unknown,
    SqlError
  > =>
    sql`INSERT OR REPLACE INTO vectors (key, vector) VALUES (${keyOf(candidate)}, ${bytesOf(vector)})`;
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
      yield* sql.withTransaction(saveAll).pipe(Effect.mapError(unsaved));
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
