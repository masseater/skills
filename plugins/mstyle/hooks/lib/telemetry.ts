import {
  Array as Arr,
  Config,
  Effect,
  FileSystem,
  Option,
  Path,
  Predicate,
  String as Str,
  pipe,
} from "effect";

import { allSimpleCommands } from "./shell-commands.ts";

/** @hime5 mstyle.hooks.lib.telemetry.target */
export type Target =
  | { readonly repo: string; readonly path: string }
  | { readonly plugin: string; readonly path: string }
  | { readonly path: string };

/** @hime5 mstyle.hooks.lib.telemetry.spool-event */
export type SpoolEvent =
  | {
      readonly at: string;
      readonly kind: "tool";
      readonly tool: string;
      readonly paths: readonly string[];
      readonly cwd: string;
    }
  | { readonly at: string; readonly kind: "skill"; readonly name: string }
  | {
      readonly at: string;
      readonly kind: "injected";
      readonly name: string;
      readonly sha: string;
      readonly source: string;
    };

/** @hime5 mstyle.hooks.lib.telemetry.telemetry-event */
export type TelemetryEvent =
  | {
      readonly at: string;
      readonly kind: "tool";
      readonly tool: string;
      readonly targets: readonly Target[];
    }
  | Exclude<SpoolEvent, { readonly kind: "tool" }>
  | { readonly kind: "skills_offered"; readonly names: readonly string[] }
  | { readonly kind: "instructions"; readonly targets: readonly Target[] }
  | {
      readonly kind: "hook";
      readonly hookEvent: string;
      readonly type: string;
      readonly command: string;
    }
  | { readonly kind: "suggested"; readonly source: string; readonly names: readonly string[] }
  | {
      readonly kind: "denied";
      readonly hookEvent: string;
      readonly tool: string;
      readonly reason: string;
    };

/** @hime5 mstyle.hooks.lib.telemetry.destination */
export interface Destination {
  readonly url: string;
  readonly key: Option.Option<string>;
}

/** @hime5 mstyle.hooks.lib.telemetry.cursor */
export interface Cursor {
  readonly offset: number;
  readonly sequence: number;
}

/** @hime5 mstyle.hooks.lib.telemetry.repo-root */
export interface RepoRoot {
  readonly root: string;
  readonly repo: string;
}

/** @hime5 mstyle.hooks.lib.telemetry.newline */
const NEWLINE = 10;
/** @hime5 mstyle.hooks.lib.telemetry.nothing */
const NOTHING = 0;
/** @hime5 mstyle.hooks.lib.telemetry.next */
const NEXT = 1;
/** @hime5 mstyle.hooks.lib.telemetry.max-command-paths */
const MAX_COMMAND_PATHS = 20;
/** @hime5 mstyle.hooks.lib.telemetry.max-session-length */
const MAX_SESSION_LENGTH = 100;
/** @hime5 mstyle.hooks.lib.telemetry.git-suffix */
const GIT_SUFFIX = ".git";
/** @hime5 mstyle.hooks.lib.telemetry.unsafe */
const UNSAFE = /[^A-Za-z0-9_-]/gu;

/** @hime5 mstyle.hooks.lib.telemetry.start-index */
const START_INDEX = 0;

const trimTrailingSlashes = (value: string): string => {
  let current = value;
  while (Str.endsWith("/")(current)) {
    current = Str.slice(START_INDEX, current.length - NEXT)(current);
  }
  return current;
};

export const textOf = (value: unknown): string =>
  pipe(
    Option.liftPredicate(value, Predicate.isString),
    Option.getOrElse(() => ""),
  );

const filled = (name: string): Config.Config<Option.Option<string>> =>
  Config.option(Config.String(name)).pipe(
    Config.map((value) => pipe(value, Option.map(Str.trim), Option.filter(Str.isNonEmpty))),
  );

/** @internal */
export const destination = Effect.fn("destination")(function* destination() {
  const pluginUrl = yield* filled("CLAUDE_PLUGIN_OPTION_TELEMETRY_URL");
  const agentUrl = yield* filled("AGENT_TELEMETRY_URL");
  const pluginKey = yield* filled("CLAUDE_PLUGIN_OPTION_TELEMETRY_API_KEY");
  const agentKey = yield* filled("AGENT_TELEMETRY_API_KEY");
  return pipe(
    Option.orElse(pluginUrl, () => agentUrl),
    Option.map((url): Destination => ({
      url: trimTrailingSlashes(url),
      key: Option.orElse(pluginKey, () => agentKey),
    })),
  );
});

export const completeLines = (bytes: Uint8Array): { text: string; consumed: number } =>
  pipe(
    Option.liftPredicate(bytes.lastIndexOf(NEWLINE), (end) => end >= NOTHING),
    Option.match({
      onNone: () => ({ text: "", consumed: NOTHING }),
      onSome: (end) => ({
        text: new TextDecoder().decode(bytes.subarray(NOTHING, end + NEXT)),
        consumed: end + NEXT,
      }),
    }),
  );

const isFile = Effect.fn("isFile")(function* isFile(file: string) {
  const fs = yield* FileSystem.FileSystem;
  return yield* fs.stat(file).pipe(
    Effect.map((info) => info.type === "File"),
    Effect.orElseSucceed(() => false),
  );
});

const looksLikePath = (word: string): boolean =>
  !Str.startsWith("-")(word) && (Str.includes("/")(word) || Str.includes(".")(word));

/** @internal */
export const commandPaths = Effect.fn("commandPaths")(function* commandPaths(
  command: string,
  cwd: string,
) {
  const path = yield* Path.Path;
  const candidates = pipe(
    allSimpleCommands(command),
    Arr.flatMap((simple) => [...simple.words, ...simple.redirectTargets]),
    Arr.filter(looksLikePath),
    Arr.map((word) => path.resolve(cwd, word)),
  );
  const files = yield* Effect.filter(candidates, isFile, { concurrency: 1 });
  return pipe(Arr.dedupe(files), Arr.take(MAX_COMMAND_PATHS));
});

/** @hime5 mstyle.hooks.lib.telemetry.tool-event-input */
export type ToolEventInput = Readonly<{
  tool_name: string;
  tool_input: Readonly<Record<string, unknown>>;
  cwd: string;
}>;

const skillEvent = (
  args: Readonly<Record<string, unknown>>,
  at: string,
): Option.Option<SpoolEvent> =>
  pipe(
    Option.liftPredicate(textOf(args["skill"]), Str.isNonEmpty),
    Option.orElse(() => Option.liftPredicate(textOf(args["name"]), Str.isNonEmpty)),
    Option.map((name): SpoolEvent => ({ at, kind: "skill", name })),
  );

const pathsOf = Effect.fn("pathsOf")(function* pathsOf(input: ToolEventInput) {
  const path = yield* Path.Path;
  const args = input.tool_input;
  if (input.tool_name === "Bash") {
    return yield* commandPaths(textOf(args["command"]), input.cwd);
  }
  return pipe(
    [args["file_path"], args["notebook_path"], args["path"]],
    Arr.map((value) => textOf(value)),
    Arr.filter(Str.isNonEmpty),
    Arr.map((file) => path.resolve(input.cwd, file)),
  );
});

/** @internal */
export const toolEvent = Effect.fn("toolEvent")(function* toolEvent(
  input: ToolEventInput,
  at: string,
) {
  if (input.tool_name === "Skill") {
    return skillEvent(input.tool_input, at);
  }
  const paths = yield* pathsOf(input);
  return Option.some<SpoolEvent>({
    at,
    kind: "tool",
    tool: input.tool_name,
    paths,
    cwd: input.cwd,
  });
});

const rootFrom = (
  dir: string,
): Effect.Effect<Option.Option<string>, never, FileSystem.FileSystem | Path.Path> =>
  Effect.gen(function* rootFromDir() {
    const fs = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    const found = yield* fs.exists(path.join(dir, ".git")).pipe(Effect.orElseSucceed(() => false));
    if (found) {
      return Option.some(dir);
    }
    const parent = path.dirname(dir);
    if (parent === dir) {
      return Option.none<string>();
    }
    return yield* rootFrom(parent);
  });

/** @internal */
export const rootOf = Effect.fn("rootOf")(function* rootOf(file: string) {
  const path = yield* Path.Path;
  const plain = yield* isFile(file);
  if (plain) {
    return yield* rootFrom(path.dirname(file));
  }
  return yield* rootFrom(file);
});

const underHome = (file: string, home: string): string => {
  if (Str.isNonEmpty(home) && Str.startsWith(`${home}/`)(file)) {
    return `~${Str.slice(home.length)(file)}`;
  }
  return file;
};

/** @hime5 mstyle.hooks.lib.telemetry.plugins-offset */
const PLUGINS_OFFSET = 1;
/** @hime5 mstyle.hooks.lib.telemetry.cache-offset */
const CACHE_OFFSET = 2;
/** @hime5 mstyle.hooks.lib.telemetry.marketplace-offset */
const MARKETPLACE_OFFSET = 3;
/** @hime5 mstyle.hooks.lib.telemetry.plugin-offset */
const PLUGIN_OFFSET = 4;
/** @hime5 mstyle.hooks.lib.telemetry.min-cache-tail */
const MIN_CACHE_TAIL = 5;
/** @hime5 mstyle.hooks.lib.telemetry.rest-offset */
const REST_OFFSET = 6;
/** @hime5 mstyle.hooks.lib.telemetry.min-repo-parts */
const MIN_REPO_PARTS = 2;
/** @hime5 mstyle.hooks.lib.telemetry.owner-index */
const OWNER_INDEX = -2;
/** @hime5 mstyle.hooks.lib.telemetry.repo-index */
const REPO_INDEX = -1;

const cachedPlugin = (file: string): Option.Option<Target> => {
  const segments = pipe(
    file,
    Str.replaceAll("\\", "/"),
    Str.split("/"),
    Arr.filter(Str.isNonEmpty),
  );
  for (let index = 0; index + MIN_CACHE_TAIL < segments.length; index += NEXT) {
    if (
      segments[index] === ".claude" &&
      segments[index + PLUGINS_OFFSET] === "plugins" &&
      segments[index + CACHE_OFFSET] === "cache"
    ) {
      const marketplace = Arr.get(segments, index + MARKETPLACE_OFFSET);
      const plugin = Arr.get(segments, index + PLUGIN_OFFSET);
      const rest = Arr.join(segments.slice(index + REST_OFFSET), "/");
      if (Option.isSome(marketplace) && Option.isSome(plugin)) {
        return Option.some<Target>({
          plugin: `${plugin.value}@${marketplace.value}`,
          path: rest,
        });
      }
    }
  }
  return Option.none();
};

export const targetOf = (file: string, found: Option.Option<RepoRoot>, home: string): Target =>
  pipe(
    cachedPlugin(file),
    Option.orElse(() =>
      pipe(
        found,
        Option.map((repo): Target => ({
          repo: repo.repo,
          path: Str.slice(repo.root.length + NEXT)(file),
        })),
      ),
    ),
    Option.getOrElse((): Target => ({ path: underHome(file, home) })),
  );

const stripGitSuffix = (remote: string): string => {
  if (Str.endsWith(GIT_SUFFIX)(remote)) {
    return Str.slice(START_INDEX, -GIT_SUFFIX.length)(remote);
  }
  return remote;
};

const pathOfRemote = (remote: string): string => {
  if (URL.canParse(remote)) {
    return new URL(remote).pathname;
  }
  return remote;
};

export const repositoryName = (remote: string): string => {
  const withoutGit = stripGitSuffix(remote);
  const pathText = pathOfRemote(withoutGit);
  const afterColon = pipe(
    Str.lastIndexOf(":")(pathText),
    Option.map((index) => Str.slice(index + NEXT)(pathText)),
    Option.getOrElse(() => pathText),
  );
  const parts = pipe(afterColon, Str.split("/"), Arr.filter(Str.isNonEmpty));
  if (parts.length >= MIN_REPO_PARTS) {
    const owner = parts.at(OWNER_INDEX);
    const repo = parts.at(REPO_INDEX);
    if (Predicate.isString(owner) && Predicate.isString(repo)) {
      return `${owner}/${repo}`;
    }
  }
  return withoutGit;
};

export const batchUrl = (to: Destination, session: string, sequence: number): string => {
  const safe = pipe(session, Str.replaceAll(UNSAFE, "_"), Str.takeLeft(MAX_SESSION_LENGTH));
  return `${to.url}/v1/batches/${safe}/${sequence}`;
};
