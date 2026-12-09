import { SqliteClient } from "@effect/sql-sqlite-node";
import { Layer } from "effect";
import type { FileSystem, Path } from "effect";
import type { SqlError } from "effect/sql/SqlError";

import { embedderLayer } from "#/hooks/embedder.ts";
import type { EmbeddingFailed } from "#/hooks/embedding-failed.ts";
import type { VectorsUnsaved } from "#/hooks/vectors-unsaved.ts";

import { workspaceIndexLayer } from "./workspace-index.ts";
import type { WorkspaceIndex } from "./workspace-index.ts";

const MODEL_DIRECTORY = "models";
const VECTOR_FILE = "vectors.sqlite";

/** @internal */
export const indexLayerIn = (
  path: Path.Path,
  dataDirectory: string,
): Layer.Layer<
  WorkspaceIndex,
  EmbeddingFailed | VectorsUnsaved | SqlError,
  FileSystem.FileSystem | Path.Path
> => {
  const embedder = embedderLayer(path.join(dataDirectory, MODEL_DIRECTORY));
  const vectors = SqliteClient.layer({ filename: path.join(dataDirectory, VECTOR_FILE) });
  return Layer.provide(workspaceIndexLayer, [embedder, vectors]);
};
