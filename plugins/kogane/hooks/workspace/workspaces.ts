import { findWorkspaceProjectsNoCheck } from "@pnpm/workspace.projects-reader";
import type { Project } from "@pnpm/workspace.projects-reader";
import { readWorkspaceManifest } from "@pnpm/workspace.workspace-manifest-reader";
import { Array as Arr, Effect, Option, Path, String as Str, pipe } from "effect";

import { Kinds } from "#hooks/api/index.ts";
import type { Kind } from "#hooks/api/index.ts";

import { WorkspaceUnreadable } from "./workspace-unreadable.ts";

/** @hime5 kogane.hooks-workspace-workspaces.workspace */
export interface Workspace {
  readonly kind: Kind;
  readonly name: string;
  readonly directory: string;
  readonly description: string;
}

const unreadable = (cause: unknown): WorkspaceUnreadable => WorkspaceUnreadable.make({ cause });

const patternsIn = (root: string): Effect.Effect<readonly string[], WorkspaceUnreadable> =>
  Effect.tryPromise({ try: () => readWorkspaceManifest(root), catch: unreadable }).pipe(
    Effect.map((manifest) =>
      pipe(
        Option.fromUndefinedOr(manifest),
        Option.flatMap(({ packages }) => Option.fromUndefinedOr(packages)),
        Option.getOrElse((): readonly string[] => []),
      ),
    ),
  );

const projectsIn = (
  root: string,
  patterns: readonly string[],
): Effect.Effect<readonly Project[], WorkspaceUnreadable> =>
  Effect.tryPromise({
    try: () => findWorkspaceProjectsNoCheck(root, { patterns: [...patterns] }),
    catch: unreadable,
  });

/** @internal */
export const workspaceProjects = Effect.fn("workspaceProjects")(function* workspaceProjects(
  root: string,
) {
  const patterns = yield* patternsIn(root);
  if (!Arr.isReadonlyArrayNonEmpty(patterns)) {
    return [];
  }
  return yield* projectsIn(root, patterns);
});

/** @internal */
export const workspacesIn = (
  root: string,
  projects: readonly Project[],
): Effect.Effect<readonly Workspace[], never, Path.Path> =>
  Effect.gen(function* workspacesOf() {
    const path = yield* Path.Path;
    return pipe(
      projects,
      Arr.map(({ rootDir, manifest }): Workspace => ({
        kind: Kinds.enums.workspace,
        name: Option.getOrElse(Option.fromUndefinedOr(manifest.name), () => ""),
        directory: path.relative(root, rootDir),
        description: Option.getOrElse(Option.fromUndefinedOr(manifest.description), () => ""),
      })),
      Arr.filter(
        ({ directory, description }) => Str.isNonEmpty(directory) && Str.isNonEmpty(description),
      ),
    );
  });
