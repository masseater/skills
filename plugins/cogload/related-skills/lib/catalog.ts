import { homedir } from "node:os";

import {
  Array as Arr,
  Effect,
  FileSystem,
  Option,
  Path,
  Record as Rec,
  Ref,
  Schema,
  String as Str,
  pipe,
} from "effect";

import { frontmatterOf } from "./frontmatter.ts";

export interface Skill {
  readonly name: string;
  readonly description: string;
  readonly body: string;
  readonly file: string;
  readonly invocable: boolean;
}

const SKIP = new Set([".git", "node_modules", "dist", "build", ".cache"]);
const MAX_DEPTH = 5;
const START_DEPTH = 0;
const NEXT = 1;
const skillIn = (file: string, fallbackName: string, content: string): Skill => {
  const { fields, body } = frontmatterOf(content);
  const field = (key: string): Option.Option<string> =>
    pipe(Rec.get(fields, key), Option.filter(Str.isNonEmpty));
  return {
    name: Option.getOrElse(field("name"), () => fallbackName),
    description: Option.getOrElse(Rec.get(fields, "description"), () => ""),
    body,
    file,
    invocable: !Option.contains(Rec.get(fields, "disable-model-invocation"), "true"),
  };
};

/** @internal */
export const skillOf = Effect.fn("skillOf")(function* skillOf(file: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const text = yield* fs.readFileString(file).pipe(Effect.option);
  const fallbackName = path.basename(path.dirname(file));
  return pipe(
    text,
    Option.map((content) => skillIn(file, fallbackName, content)),
  );
});

type Seen = Ref.Ref<ReadonlySet<string>>;

interface Walk {
  readonly seen: Seen;
  readonly depth: number;
}

const isDirectory = Effect.fn("isDirectory")(function* isDirectory(dir: string) {
  const fs = yield* FileSystem.FileSystem;
  return yield* fs.stat(dir).pipe(
    Effect.map((info) => info.type === "Directory"),
    Effect.orElseSucceed(() => false),
  );
});

const firstVisit = Effect.fn("firstVisit")(function* firstVisit(seen: Seen, dir: string) {
  const fs = yield* FileSystem.FileSystem;
  const real = yield* fs.realPath(dir).pipe(Effect.option);
  if (Option.isNone(real)) {
    return false;
  }
  const known = yield* Ref.get(seen);
  if (known.has(real.value)) {
    return false;
  }
  yield* Ref.set(seen, new Set([...known, real.value]));
  return true;
});

const childDirectories = Effect.fn("childDirectories")(function* childDirectories(dir: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const entries = yield* fs.readDirectory(dir).pipe(Effect.orElseSucceed((): string[] => []));
  const children = pipe(
    entries,
    Arr.filter((entry) => !SKIP.has(entry)),
    Arr.map((entry) => path.join(dir, entry)),
  );
  return yield* Effect.filter(children, isDirectory, { concurrency: 1 });
});

const skillFileIn = Effect.fn("skillFileIn")(function* skillFileIn(dir: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const skillFile = path.join(dir, "SKILL.md");
  const isSkill = yield* fs.exists(skillFile).pipe(Effect.orElseSucceed(() => false));
  return Option.liftPredicate(skillFile, () => isSkill);
});

const stopAt = Effect.fn("stopAt")(function* stopAt(dir: string, state: Walk) {
  const first = yield* firstVisit(state.seen, dir);
  if (!first) {
    return Option.some<readonly string[]>([]);
  }
  const skillFile = yield* skillFileIn(dir);
  if (Option.isSome(skillFile)) {
    return Option.some<readonly string[]>([skillFile.value]);
  }
  if (state.depth >= MAX_DEPTH) {
    return Option.some<readonly string[]>([]);
  }
  return Option.none<readonly string[]>();
});

const walk = (
  dir: string,
  state: Walk,
): Effect.Effect<readonly string[], never, FileSystem.FileSystem | Path.Path> =>
  Effect.gen(function* walkDir() {
    const stopped = yield* stopAt(dir, state);
    if (Option.isSome(stopped)) {
      return stopped.value;
    }
    const dirs = yield* childDirectories(dir);
    const next = { ...state, depth: state.depth + NEXT };
    const found = yield* Effect.forEach(dirs, (child) => walk(child, next), { concurrency: 1 });
    return Arr.flatten(found);
  });

const Installs = Schema.Array(Schema.Struct({ installPath: Schema.String }));
const InstalledPlugins = Schema.Struct({
  plugins: Schema.Record(Schema.String, Installs),
}).pipe(Schema.fromJsonString);
const decodeInstalled = Schema.decodeUnknownEffect(InstalledPlugins);

const pluginRoots = Effect.fn("pluginRoots")(function* pluginRoots(home: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const file = path.join(home, ".claude", "plugins", "installed_plugins.json");
  return yield* fs.readFileString(file).pipe(
    Effect.flatMap(decodeInstalled),
    Effect.map((installed) =>
      pipe(
        Rec.values(installed.plugins),
        Arr.flatten,
        Arr.map((entry) => path.join(entry.installPath, "skills")),
      ),
    ),
    Effect.orElseSucceed((): readonly string[] => []),
  );
});

const projectRoots = Effect.fn("projectRoots")(function* projectRoots(dir: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const entries = yield* fs.readDirectory(dir).pipe(Effect.orElseSucceed((): string[] => []));
  const children = pipe(
    entries,
    Arr.filter((entry) => !Str.startsWith(".")(entry)),
    Arr.map((entry) => path.join(dir, entry)),
  );
  return pipe(
    [dir, ...children],
    Arr.map((candidate) => path.join(candidate, ".claude", "skills")),
  );
});

/** @internal */
export const skillRoots = Effect.fn("skillRoots")(function* skillRoots(
  cwd: string,
  home: string = homedir(),
) {
  const path = yield* Path.Path;
  const projects = yield* projectRoots(cwd);
  const plugins = yield* pluginRoots(home);
  return [
    ...projects,
    path.join(home, ".claude", "skills"),
    path.join(home, ".claude", "plugins", "synced"),
    ...plugins,
  ];
});

/** @internal */
export const findSkills = Effect.fn("findSkills")(function* findSkills(roots: readonly string[]) {
  const seen: Seen = yield* Ref.make<ReadonlySet<string>>(new Set());
  const files = yield* Effect.forEach(roots, (root) => walk(root, { seen, depth: START_DEPTH }), {
    concurrency: 1,
  });
  const skills = yield* Effect.forEach(Arr.flatten(files), skillOf, { concurrency: 1 });
  return Arr.getSomes(skills);
});

const baseName = (listed: string): string =>
  pipe(
    Str.split(":")(listed),
    Arr.last,
    Option.getOrElse(() => listed),
  );

const prefixOf = (listed: string): Option.Option<string> =>
  pipe(
    Str.lastIndexOf(":")(listed),
    Option.map((colon) => Str.takeLeft(listed, colon)),
  );

export interface Listed extends Skill {
  readonly listed: string;
}

const chosen = (group: readonly Skill[], listed: string): Option.Option<Skill> =>
  pipe(
    prefixOf(listed),
    Option.flatMap((prefix) =>
      Arr.findFirst(group, (skill) => Str.includes(`/${prefix}/`)(skill.file)),
    ),
    Option.orElse(() => Arr.head(group)),
  );

const listedAs = (skill: Skill, listed: string): Listed => ({ ...skill, listed });

export const matchListing = (
  skills: readonly Skill[],
  names: readonly string[],
): readonly Listed[] => {
  const byName = Arr.groupBy(skills, (skill) => skill.name);
  return pipe(
    names,
    Arr.map((name) =>
      pipe(
        Rec.get(byName, baseName(name)),
        Option.flatMap((group) => chosen(group, name)),
        Option.map((skill) => listedAs(skill, name)),
      ),
    ),
    Arr.getSomes,
  );
};
