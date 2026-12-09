import { homedir } from "node:os";

import { Array as Arr, Effect, Option, Record as Rec, Ref, String as Str, pipe } from "effect";

import { gitOutput } from "./git.ts";
import { repositoryName, rootOf, targetOf } from "./telemetry.ts";
import type { Target } from "./telemetry.ts";

/** @hime5 mstyle.hooks.lib.repositories.repository */
export interface Repository {
  readonly root: string;
  readonly repo: string;
  readonly head: string;
}

/** @hime5 mstyle.hooks.lib.repositories.repositories */
export type Repositories = Ref.Ref<Readonly<Record<string, Repository>>>;

/** @hime5 mstyle.hooks.lib.repositories.sequential */
const sequential = { concurrency: 1 } as const;

const discovered = Effect.fn("discovered")(function* discovered(root: string) {
  const remote = yield* gitOutput(root, ["remote", "get-url", "origin"]);
  const head = yield* gitOutput(root, ["rev-parse", "HEAD"]);
  const repo = pipe(
    remote,
    Option.map(repositoryName),
    Option.filter(Str.isNonEmpty),
    Option.getOrElse(() => root),
  );
  return { root, repo, head: Option.getOrElse(head, () => "") } satisfies Repository;
});

const repositoryAt = Effect.fn("repositoryAt")(function* repositoryAt(
  repositories: Repositories,
  root: string,
) {
  const known = yield* Ref.get(repositories);
  const cached = Rec.get(known, root);
  if (Option.isSome(cached)) {
    return cached.value;
  }
  const found = yield* discovered(root);
  yield* Ref.update(repositories, Rec.set(root, found));
  return found;
});

/** @internal */
export const targetIn = Effect.fn("targetIn")(function* targetIn(
  repositories: Repositories,
  file: string,
) {
  const root = yield* rootOf(file);
  const dirs = Option.toArray(root);
  const found = yield* Effect.forEach(dirs, (dir) => repositoryAt(repositories, dir), sequential);
  return targetOf(file, Arr.head(found), homedir()) satisfies Target;
});

/** @internal */
export const targetsIn = Effect.fn("targetsIn")(function* targetsIn(
  repositories: Repositories,
  files: readonly string[],
) {
  return yield* Effect.forEach(files, (file) => targetIn(repositories, file), sequential);
});
