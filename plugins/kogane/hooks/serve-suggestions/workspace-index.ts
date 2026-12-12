import type { SqliteClient } from "@effect/sql-sqlite-node";
import type { EffectLogger } from "drizzle-orm/effect-core";
import { Array as Arr, Context, Effect, Layer, pipe } from "effect";
import type { FileSystem, Path } from "effect";

import type { Suggestion } from "#hooks/api/index.ts";
import { Embedder } from "#hooks/embedder.ts";
import type { EmbeddingFailed } from "#hooks/embedding-failed.ts";
import type { VectorsUnsaved } from "#hooks/vectors-unsaved.ts";
import {
  dependenciesIn,
  monorepoRoots,
  workspaceProjects,
  workspacesIn,
} from "#hooks/workspace/index.ts";
import type { Kind, WorkspaceUnreadable } from "#hooks/workspace/index.ts";

import { rank } from "./rank.ts";
import type { Scored } from "./rank.ts";
import { vectorStore } from "./vector-store.ts";
import type { Located } from "./vector-store.ts";

/** @hime5 kogane.hooks-serve-suggestions-workspace-index.root-concurrency */
const ROOT_CONCURRENCY = 4;

export class WorkspaceIndex extends Context.Service<
  WorkspaceIndex,
  {
    readonly suggest: (
      directory: string,
      prompt: string,
    ) => Effect.Effect<
      readonly Suggestion[],
      EmbeddingFailed | VectorsUnsaved | WorkspaceUnreadable
    >;
  }
>()("kogane/hooks/serve-suggestions/workspace-index/WorkspaceIndex") {}

const locatedIn = Effect.fn("locatedIn")(function* locatedIn(root: string) {
  const projects = yield* workspaceProjects(root);
  const own = yield* workspacesIn(root, projects);
  const dependencies = yield* dependenciesIn(root, projects);
  const workspaces = [...own, ...dependencies];
  return pipe(
    workspaces,
    Arr.map((workspace): Located => ({ root, workspace })),
  );
});

const identities: Readonly<Record<Kind, (located: Located) => string>> = {
  workspace: ({ root, workspace }) => `${root}/${workspace.directory}`,
  dependency: ({ workspace }) => workspace.name,
};

const identityOf = (located: Located): string => identities[located.workspace.kind](located);

const located = Effect.fn("located")(function* located(directory: string) {
  const roots = yield* monorepoRoots(directory);
  const found = yield* Effect.forEach(roots, locatedIn, { concurrency: ROOT_CONCURRENCY });
  return pipe(
    Arr.flatten(found),
    Arr.dedupeWith((left, right) => identityOf(left) === identityOf(right)),
  );
});

const suggestionOf = ({ item: { root, workspace }, score }: Scored<Located>): Suggestion => ({
  kind: workspace.kind,
  name: workspace.name,
  root,
  directory: workspace.directory,
  description: workspace.description,
  score,
});

/** @internal */
export const workspaceIndexLayer: Layer.Layer<
  WorkspaceIndex,
  VectorsUnsaved,
  Embedder | SqliteClient.SqliteClient | EffectLogger | FileSystem.FileSystem | Path.Path
> = Layer.effect(
  WorkspaceIndex,
  Effect.gen(function* workspaceIndex() {
    const embedder = yield* Embedder;
    const services = yield* Effect.context<FileSystem.FileSystem | Path.Path>();
    const store = yield* vectorStore(embedder);
    return WorkspaceIndex.of({
      suggest: Effect.fn("suggest")(function* suggest(directory: string, prompt: string) {
        const candidates = yield* located(directory);
        yield* store.embedMissing(candidates);
        const query = yield* embedder.embedQuery(prompt);
        return pipe(rank(query)(store.vectorsOf(candidates)), Arr.map(suggestionOf));
      }, Effect.provideContext(services)),
    });
  }),
);
