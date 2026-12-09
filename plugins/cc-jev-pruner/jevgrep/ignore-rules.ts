import { Array as Arr, Effect, FileSystem, Option, Path, Predicate, Ref, pipe } from "effect";
import ignore from "ignore";
import type { Ignore } from "ignore";

import { MAX_IGNORE_BYTES } from "#jevgrep/eligibility.ts";

/** @hime5 cc-jev-pruner.jevgrep-ignore-rules.scope */
export interface Scope {
  readonly directory: string;
  readonly git: Option.Option<Ignore>;
  readonly search: Option.Option<Ignore>;
}

/** @hime5 cc-jev-pruner.jevgrep-ignore-rules.rule-cache */
export type RuleCache = Ref.Ref<ReadonlyMap<string, Option.Option<Ignore>>>;

export const makeRuleCache: Effect.Effect<RuleCache> = Ref.make<
  ReadonlyMap<string, Option.Option<Ignore>>
>(new Map());

export const isNotFound = (failure: { readonly reason: unknown }): boolean =>
  Predicate.isTagged(failure.reason, "NotFound");

const loadRules = Effect.fn("loadRules")(function* loadRules(file: string) {
  const fs = yield* FileSystem.FileSystem;
  const info = yield* fs.lstat(file);
  if (info.type !== "File" || Number(info.size) > MAX_IGNORE_BYTES) {
    return Option.none<Ignore>();
  }
  const text = yield* fs.readFileString(file);
  return Option.some(ignore().add(text));
});

const cachedRules = Effect.fn("cachedRules")(function* cachedRules(cache: RuleCache, file: string) {
  const known = Option.fromUndefinedOr((yield* Ref.get(cache)).get(file));
  if (Option.isSome(known)) {
    return known.value;
  }
  const rules = yield* loadRules(file).pipe(
    Effect.catchIf(isNotFound, () => Effect.succeed(Option.none<Ignore>())),
  );
  yield* Ref.update(cache, (before) => new Map([...before, [file, rules]]));
  return rules;
});

/** @internal */
export const scopeAt = Effect.fn("scopeAt")(function* scopeAt(cache: RuleCache, directory: string) {
  const path = yield* Path.Path;
  const git = yield* cachedRules(cache, path.join(directory, ".gitignore"));
  const search = yield* cachedRules(cache, path.join(directory, ".ignore"));
  return { directory, git, search } satisfies Scope;
});

/** @internal */
export const startsRepository = Effect.fn("startsRepository")(function* startsRepository(
  directory: string,
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  return yield* fs.exists(path.join(directory, ".git"));
});

export const withoutGit = (scopes: readonly Scope[]): readonly Scope[] =>
  pipe(
    scopes,
    Arr.map((scope): Scope => ({
      directory: scope.directory,
      git: Option.none(),
      search: scope.search,
    })),
  );

const verdict = (ignored: boolean, matcher: Ignore, candidate: string): boolean => {
  const result = matcher.test(candidate);
  if (result.ignored) {
    return true;
  }
  if (result.unignored) {
    return false;
  }
  return ignored;
};

export const ignoredBy = (
  scopes: readonly Scope[],
  candidate: (scope: Scope) => string,
): boolean => {
  let ignored = false;
  for (const scope of scopes) {
    for (const matcher of Option.toArray(scope.git)) {
      ignored = verdict(ignored, matcher, candidate(scope));
    }
    for (const matcher of Option.toArray(scope.search)) {
      ignored = verdict(ignored, matcher, candidate(scope));
    }
  }
  return ignored;
};
