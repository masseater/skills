import {
  Array as Arr,
  Effect,
  FileSystem,
  Option,
  Path,
  Schema,
  String as Str,
  pipe,
} from "effect";
import type { Ignore } from "ignore";

import { choose } from "#hooks/index.ts";
import { isDependencyDirectory, isHidden, isSensitiveName } from "#jevgrep/eligibility.ts";
import {
  ignoredBy,
  isNotFound,
  scopeAt,
  startsRepository,
  withoutGit,
} from "#jevgrep/ignore-rules.ts";
import type { RuleCache, Scope } from "#jevgrep/ignore-rules.ts";
import type { FilesystemPolicy } from "#jevgrep/types.ts";

/** @hime5 cc-jev-pruner.jevgrep-admission.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.jevgrep-admission.one */
const ONE = 1;

/** @hime5 cc-jev-pruner.jevgrep-admission.eligible */
export interface Eligible {
  readonly kind: "eligible";
  readonly path: string;
  readonly absolute: string;
  readonly directory: boolean;
  readonly size: number;
}

/** @hime5 cc-jev-pruner.jevgrep-admission.refusal */
export type Refusal =
  | { readonly kind: "excluded"; readonly reason: string }
  | { readonly kind: "issue"; readonly issue: string };

/** @hime5 cc-jev-pruner.jevgrep-admission.admission */
export type Admission = Eligible | Refusal;

const taggedError = Schema.TaggedError;

class Stopped extends taggedError<Stopped, { readonly brand: unique symbol }>()("Stopped", {
  reason: Schema.String,
}) {}

export const excluded = (reason: string): Refusal => ({ kind: "excluded", reason });

export const issue = (kind: string): Refusal => ({ kind: "issue", issue: kind });

const stop = (reason: string): Effect.Effect<never, Stopped> =>
  Effect.fail(Stopped.make({ reason }));

/** @hime5 cc-jev-pruner.jevgrep-admission.env */
export interface Env {
  readonly root: string;
  readonly policy: FilesystemPolicy;
  readonly rules: RuleCache;
  readonly exclude: Option.Option<Ignore>;
  readonly protectedPaths: readonly string[];
}

const within = (path: Path.Path, base: string, target: string): boolean => {
  const relative = path.relative(base, target);
  return (
    relative === "" ||
    (relative !== ".." && !Str.startsWith(`..${path.sep}`)(relative) && !path.isAbsolute(relative))
  );
};

const isProtected = Effect.fn("isProtected")(function* isProtected(env: Env, absolute: string) {
  const path = yield* Path.Path;
  return (
    Arr.contains(Str.split(path.sep)(absolute), ".git") ||
    pipe(
      env.protectedPaths,
      Arr.some((guarded) => within(path, guarded, absolute)),
    )
  );
});

/** @hime5 cc-jev-pruner.jevgrep-admission.named */
interface Named {
  readonly path: string;
  readonly absolute: string;
  readonly components: readonly string[];
}

const nameOf = Effect.fn("nameOf")(function* nameOf(env: Env, input: string) {
  const path = yield* Path.Path;
  const absolute = path.resolve(env.root, input);
  if (path.isAbsolute(input) || !within(path, env.root, absolute)) {
    return Option.none<Named>();
  }
  const relative = pipe(path.relative(env.root, absolute), Str.split(path.sep), Arr.join("/"));
  const components = pipe(Str.split("/")(relative), Arr.filter(Str.isNonEmpty));
  return Option.some({ path: relative, absolute, components });
});

const scopesFor = Effect.fn("scopesFor")(function* scopesFor(
  env: Env,
  directory: string,
  scopes: readonly Scope[],
) {
  if (env.policy.noIgnore) {
    return scopes;
  }
  const nested = directory !== env.root && (yield* startsRepository(directory));
  const scope = yield* scopeAt(env.rules, directory);
  return [...choose(nested, withoutGit(scopes), scopes), scope];
});

/** @hime5 cc-jev-pruner.jevgrep-admission.step */
interface Step {
  readonly name: string;
  readonly absolute: string;
  readonly rootRelative: string;
  readonly scopes: readonly Scope[];
}

const nameReason = (env: Env, name: string): Option.Option<string> => {
  if (!env.policy.hidden && isHidden(name)) {
    return Option.some("hidden");
  }
  if (isSensitiveName(name)) {
    return Option.some("sensitive_name");
  }
  return Option.none();
};

const typeReason = (env: Env, step: Step, info: FileSystem.File.Info): Option.Option<string> => {
  if (info.type === "SymbolicLink") {
    return Option.some("symlink");
  }
  if (info.type !== "Directory" && info.type !== "File") {
    return Option.some("special_file");
  }
  if (
    info.type === "Directory" &&
    !env.policy.includeDependencies &&
    isDependencyDirectory(step.name)
  ) {
    return Option.some("dependency");
  }
  return Option.none();
};

const ruleReason = (
  env: Env,
  step: Step,
  directory: boolean,
): Effect.Effect<Option.Option<string>, never, Path.Path> =>
  Path.Path.pipe(
    Effect.map((path) => {
      const slash = choose(directory, "/", "");
      const candidate = (scope: Scope): string =>
        `${pipe(path.relative(scope.directory, step.absolute), Str.split(path.sep), Arr.join("/"))}${slash}`;
      if (ignoredBy(step.scopes, candidate)) {
        return Option.some("ignored");
      }
      const excludedByPattern = pipe(
        env.exclude,
        Option.exists((rules) => rules.ignores(`${step.rootRelative}${slash}`)),
      );
      return choose(excludedByPattern, Option.some("exclude_pattern"), Option.none<string>());
    }),
  );

const inspectStep = Effect.fn("inspectStep")(function* inspectStep(env: Env, step: Step) {
  const fs = yield* FileSystem.FileSystem;
  if (yield* isProtected(env, step.absolute)) {
    return yield* stop("protected");
  }
  yield* Option.match(nameReason(env, step.name), { onNone: () => Effect.void, onSome: stop });
  const info = yield* fs.lstat(step.absolute);
  yield* Option.match(typeReason(env, step, info), { onNone: () => Effect.void, onSome: stop });
  const directory = info.type === "Directory";
  yield* Effect.flatMap(ruleReason(env, step, directory), (reason) =>
    Option.match(reason, { onNone: () => Effect.void, onSome: stop }),
  );
  return { directory, size: Number(info.size) };
});

/** @hime5 cc-jev-pruner.jevgrep-admission.walked */
interface Walked {
  readonly directory: string;
  readonly scopes: readonly Scope[];
  readonly found: { readonly directory: boolean; readonly size: number };
}

const advance = Effect.fn("advance")(function* advance(
  env: Env,
  walked: Walked,
  rootRelative: string,
) {
  const path = yield* Path.Path;
  if (!walked.found.directory) {
    return yield* stop("not_directory");
  }
  const name = pipe(
    Str.split("/")(rootRelative),
    Arr.last,
    Option.getOrElse(() => ""),
  );
  const scopes = yield* scopesFor(env, walked.directory, walked.scopes);
  const absolute = path.join(walked.directory, name);
  const found = yield* inspectStep(env, { name, absolute, rootRelative, scopes });
  return { directory: absolute, scopes, found } satisfies Walked;
});

const walk = Effect.fn("walk")(function* walk(env: Env, named: Named) {
  let walked: Walked = { directory: env.root, scopes: [], found: { directory: true, size: NONE } };
  for (const index of named.components.keys()) {
    const rootRelative = pipe(named.components, Arr.take(index + ONE), Arr.join("/"));
    walked = yield* advance(env, walked, rootRelative);
  }
  return {
    kind: "eligible",
    path: named.path,
    absolute: named.absolute,
    ...walked.found,
  } satisfies Eligible;
});

export const failureAdmission =
  (allowMissing: boolean) =>
  (failure: { readonly reason: unknown }): Refusal => {
    if (isNotFound(failure)) {
      return choose(allowMissing, excluded("missing"), issue("changed"));
    }
    return issue("unreadable");
  };

/** @internal */
export const admitWith = Effect.fn("admitWith")(function* admitWith(
  env: Env,
  input: string,
  allowMissing: boolean,
) {
  const named = yield* nameOf(env, input);
  if (Option.isNone(named)) {
    return excluded("outside_root");
  }
  if (yield* isProtected(env, named.value.absolute)) {
    return excluded("protected");
  }
  return yield* walk(env, named.value).pipe(
    Effect.catchTags({
      Stopped: (stopped) => Effect.succeed<Admission>(excluded(stopped.reason)),
      PlatformError: (failure) => failure.pipe(failureAdmission(allowMissing), Effect.succeed),
    }),
  );
});
