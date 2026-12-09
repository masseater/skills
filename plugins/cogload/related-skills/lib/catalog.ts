import { homedir } from "node:os";

import { installedPlugins } from "@r_masseater/masseater-utils/plugin-kit";
import {
  Array as Arr,
  Effect,
  FileSystem,
  Option,
  Path,
  Record as Rec,
  Ref,
  String as Str,
  pipe,
} from "effect";

import { frontmatterOf } from "#frontmatter";

import { SKIP, docsOf, keywordsOf, ownerDirectory } from "./docs.ts";
import type { Skill } from "./docs.ts";

export type { Skill } from "./docs.ts";

/** @hime5 cogload.related-skills.lib.catalog.max-depth */
const MAX_DEPTH = 5;
/** @hime5 cogload.related-skills.lib.catalog.start-depth */
const START_DEPTH = 0;
/** @hime5 cogload.related-skills.lib.catalog.next */
const NEXT = 1;
const skillIn = (file: string, fallbackName: string, content: string): Skill => {
  const { fields, body } = frontmatterOf(content);
  const field = (key: string): Option.Option<string> =>
    pipe(Rec.get(fields, key), Option.filter(Str.isNonEmpty));
  return {
    name: Option.getOrElse(field("name"), () => fallbackName),
    description: Option.getOrElse(Rec.get(fields, "description"), () => ""),
    keywords: keywordsOf(fields),
    body,
    file,
    invocable: !Option.contains(Rec.get(fields, "disable-model-invocation"), "true"),
    owner: Option.none(),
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

/** @hime5 cogload.related-skills.lib.catalog.seen */
type Seen = Ref.Ref<ReadonlySet<string>>;

/** @hime5 cogload.related-skills.lib.catalog.walk */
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

const childrenOf = Effect.fn("childrenOf")(function* childrenOf(
  dir: string,
  keep: (entry: string) => boolean,
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const entries = yield* fs.readDirectory(dir).pipe(Effect.orElseSucceed((): string[] => []));
  return pipe(
    entries,
    Arr.filter(keep),
    Arr.map((entry) => path.join(dir, entry)),
  );
});

const childDirectories = Effect.fn("childDirectories")(function* childDirectories(dir: string) {
  const children = yield* childrenOf(dir, (entry) => !SKIP.has(entry));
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

const pluginRoots = Effect.fn("pluginRoots")(function* pluginRoots(home: string) {
  const path = yield* Path.Path;
  const installed = yield* installedPlugins(home);
  return pipe(
    installed,
    Arr.map((plugin) => path.join(plugin.installPath, "skills")),
  );
});

const projectRoots = Effect.fn("projectRoots")(function* projectRoots(dir: string) {
  const path = yield* Path.Path;
  const children = yield* childrenOf(dir, (entry) => !Str.startsWith(".")(entry));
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
  const read = yield* Effect.forEach(Arr.flatten(files), skillOf, { concurrency: 1 });
  const skills = Arr.getSomes(read);
  const docs = yield* Effect.forEach(skills, docsOf, { concurrency: 1 });
  return [...skills, ...Arr.flatten(docs)];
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

/** @hime5 cogload.related-skills.lib.catalog.listed */
export interface Listed extends Skill {
  readonly listed: string;
}

export const listedName = (skill: Skill): string =>
  Option.match(skill.owner, { onNone: () => skill.name, onSome: () => skill.file });

const chosen = (group: readonly Skill[], listed: string): Option.Option<Skill> =>
  pipe(
    prefixOf(listed),
    Option.flatMap((prefix) =>
      Arr.findFirst(group, (skill) => Str.includes(`/${prefix}/`)(skill.file)),
    ),
    Option.orElse(() => Arr.head(group)),
  );

const listedAs = (skill: Skill, listed: string): Listed => ({ ...skill, listed });

const docsFor = (skills: readonly Skill[], owner: Skill): readonly Listed[] =>
  pipe(
    skills,
    Arr.filter(
      (doc) =>
        Option.contains(doc.owner, owner.name) && Str.startsWith(ownerDirectory(owner))(doc.file),
    ),
    Arr.map((doc) => listedAs(doc, doc.file)),
  );

export const matchListing = (
  skills: readonly Skill[],
  names: readonly string[],
): readonly Listed[] => {
  const byName = pipe(
    skills,
    Arr.filter((skill) => Option.isNone(skill.owner)),
    Arr.groupBy((skill) => skill.name),
  );
  const listed = pipe(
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
  const docs = pipe(
    listed,
    Arr.flatMap((skill) => docsFor(skills, skill)),
  );
  return [...listed, ...docs];
};
