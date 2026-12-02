import { Array as Arr, Config, Effect, Option, Path, String as Str, pipe } from "effect";

import { backendFrom, envFrom } from "#/hooks/backend.ts";
import { makeReader } from "#/jevgrep/filesystem.ts";
import { inventory } from "#/jevgrep/inventory.ts";
import { renderInventory } from "#/jevgrep/render-inventory.ts";
import type { PolicyArgs } from "#/jevgrep/tools.ts";
import type { FilesystemPolicy } from "#/jevgrep/types.ts";

export const HOOK = "jevgrep";
const NO_KEY =
  "No OpenRouter API key. Set the plugin's openrouter_api_key option or OPENROUTER_API_KEY.";
export const ROOT_INVALID = "The root must be an existing directory.";

const configured = Effect.fn("configured")(function* configured(name: string) {
  return yield* Config.String(name).pipe(Config.withDefault(""));
});

const variable = (name: string): Effect.Effect<string> =>
  configured(name).pipe(Effect.orElseSucceed(() => ""));

/** @internal */
export const projectDir = Effect.fn("projectDir")(function* projectDir() {
  const given = yield* variable("CLAUDE_PROJECT_DIR");
  const path = yield* Path.Path;
  return path.resolve(given);
});

export const policyOf = (args: PolicyArgs): FilesystemPolicy => ({
  hidden: args.hidden === true,
  noIgnore: args.noIgnore === true,
  includeDependencies: args.includeDependencies === true,
  exclude: pipe(
    Option.getOrElse(Option.fromUndefinedOr(args.exclude), (): readonly string[] => []),
    Arr.filter((pattern) => Str.isNonEmpty(Str.trim(pattern))),
    Arr.dedupe,
    Arr.sortBy(Str.Order),
  ),
});

/** @internal */
export const readerFor = Effect.fn("readerFor")(function* readerFor(
  root: Option.Option<string>,
  policy: FilesystemPolicy,
) {
  const path = yield* Path.Path;
  const base = yield* projectDir();
  const target = path.resolve(
    base,
    Option.getOrElse(root, () => "."),
  );
  return yield* makeReader(target, policy, []).pipe(Effect.mapError(() => ROOT_INVALID));
});

const NAMES = [
  "OPENROUTER_API_KEY",
  "OPENROUTER_MODEL",
  "CC_JEV_TEACHER_ALLOW_TRAINING",
  "GITHUB_ACTIONS",
  "CLAUDE_CODE_REMOTE",
  "CLAUDE_PLUGIN_OPTION_OPENROUTER_API_KEY",
  "CLAUDE_PLUGIN_OPTION_OPENROUTER_MODEL",
] as const;

export const backendFor = Effect.fn("backendFor")(function* backendFor(project: string) {
  const values = yield* Effect.forEach(NAMES, variable, { concurrency: 1 });
  const read = (name: string): string =>
    pipe(
      Arr.findFirstIndex(NAMES, (known) => known === name),
      Option.flatMap((index) => Arr.get(values, index)),
      Option.getOrElse(() => ""),
    );
  const options = {
    openrouter_api_key: read("CLAUDE_PLUGIN_OPTION_OPENROUTER_API_KEY"),
    openrouter_model: read("CLAUDE_PLUGIN_OPTION_OPENROUTER_MODEL"),
  };
  const jev = backendFrom(options, envFrom(read), { project, hook: HOOK, sessionId: "" });
  if (Str.isEmpty(jev.apiKey)) {
    return yield* Effect.fail(NO_KEY);
  }
  return jev;
});

export interface FilesArgs extends PolicyArgs {
  readonly root?: string | undefined;
}

/** @internal */
export const files = Effect.fn("files")(function* files(args: FilesArgs) {
  const reader = yield* readerFor(Option.fromUndefinedOr(args.root), policyOf(args));
  const counted = yield* inventory(reader);
  return renderInventory(counted);
});
