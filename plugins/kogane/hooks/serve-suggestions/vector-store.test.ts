import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { SqliteClient } from "@effect/sql-sqlite-node";
import { expect, layer } from "@effect/vitest";
import { DefaultServices } from "drizzle-orm/effect-sqlite-node";
import { Array as Arr, Effect, FileSystem, Layer, Path, Ref, pipe } from "effect";

import { Embedder } from "#hooks/embedder.ts";
import type { Document, Vector } from "#hooks/embedder.ts";

import { vectorStore } from "./vector-store.ts";
import type { Located } from "./vector-store.ts";

/** @hime5 kogane.hooks-serve-suggestions-vector-store.test.step */
const STEP = 0.1;
/** @hime5 kogane.hooks-serve-suggestions-vector-store.test.rest */
const REST = 0.2;
/** @hime5 kogane.hooks-serve-suggestions-vector-store.test.none */
const NONE = 0;
/** @hime5 kogane.hooks-serve-suggestions-vector-store.test.twice */
const TWICE = 2;

const located = (directory: string, description: string): Located => ({
  root: "/repo",
  workspace: { kind: "workspace", name: directory, directory, description },
});

/** @hime5 kogane.hooks-serve-suggestions-vector-store.test.candidates */
const CANDIDATES = [located("libs/a", "Reads files."), located("libs/b", "Writes files.")];

const vectorOf = ({ text }: Document): Vector => [text.length * STEP, REST];

const fakeEmbedder = (calls: Ref.Ref<number>, model: string): Embedder["Service"] =>
  Embedder.of({
    embedQuery: (): Effect.Effect<Vector> => Effect.succeed([STEP, REST]),
    embedDocuments: (documents): Effect.Effect<readonly Vector[]> => {
      const vectors = pipe(documents, Arr.map(vectorOf));
      return Ref.update(calls, (count): number => count + documents.length).pipe(
        Effect.as(vectors),
      );
    },
    keyOf: ({ title, text }): string => `${model}\n${title}\n${text}`,
  });

const embedWith = Effect.fn("embedWith")(function* embedWith(
  filename: string,
  calls: Ref.Ref<number>,
  model: string,
) {
  const database = yield* SqliteClient.layer({ filename }).pipe(
    Layer.merge(DefaultServices),
    Layer.build,
  );
  const store = yield* vectorStore(fakeEmbedder(calls, model)).pipe(
    Effect.provideContext(database),
  );
  yield* store.embedMissing(CANDIDATES);
  return store.vectorsOf(CANDIDATES);
}, Effect.scoped);

const twice = Effect.fn("twice")(function* twice(model: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const directory = yield* fs.makeTempDirectoryScoped({ prefix: "kogane-" });
  const filename = path.join(directory, "vector-cache.sqlite");
  const calls = yield* Ref.make(NONE);
  const first = yield* embedWith(filename, calls, "m1");
  const second = yield* embedWith(filename, calls, model);
  return { first, second, calls: yield* Ref.get(calls) };
}, Effect.scoped);

layer(nodeServices)("vectorStore", (test) => {
  test.effect("reuses the vectors a previous server saved", () =>
    Effect.gen(function* reuses() {
      const { first, second, calls } = yield* twice("m1");

      expect(calls).toBe(CANDIDATES.length);
      expect(second).toStrictEqual(first);
    }),
  );

  test.effect("embeds again when the model changes", () =>
    Effect.gen(function* embedsAgain() {
      const { calls } = yield* twice("m2");

      expect(calls).toBe(CANDIDATES.length * TWICE);
    }),
  );
});
