import { homedir } from "node:os";

import {
  Array as Arr,
  Effect,
  FileSystem,
  Option,
  Path,
  Record as Rec,
  String as Str,
  pipe,
} from "effect";
import type { PlatformError } from "effect";

import { frontmatterOf } from "./frontmatter.ts";
import { chunkLinesOf, describedUnder, uniqueChunks } from "./reach.ts";
import type { Chunk, Context, Entry, SkillText } from "./reach.ts";
import { indexOf } from "./retrieval.ts";

/** @hime5 cogload.skill-reach.sources.description-cap */
const DESCRIPTION_CAP = 1536;
/** @hime5 cogload.skill-reach.sources.hub */
const HUB = "mstyle";
/** @hime5 cogload.skill-reach.sources.scope */
const SCOPE = ":";
/** @hime5 cogload.skill-reach.sources.skill-file */
const SKILL_FILE = "SKILL.md";
/** @hime5 cogload.skill-reach.sources.skipped */
const SKIPPED: ReadonlySet<string> = new Set(["node_modules", "assets"]);
/** @hime5 cogload.skill-reach.sources.after */
const AFTER = 1;

/** @hime5 cogload.skill-reach.sources.listed */
interface Listed {
  readonly scope: Option.Option<string>;
  readonly name: string;
}

const listedOf = (listed: string): Listed =>
  Option.match(Str.indexOf(SCOPE)(listed), {
    onNone: () => ({ scope: Option.none(), name: listed }),
    onSome: (at) => ({
      scope: Option.some(Str.takeLeft(listed, at)),
      name: Str.slice(at + AFTER)(listed),
    }),
  });

const cachedCopies = Effect.fn("cachedCopies")(function* cachedCopies(scope: string, name: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const cache = path.join(homedir(), ".claude", "plugins", "cache");
  const marketplaces = yield* fs
    .readDirectory(cache)
    .pipe(Effect.orElseSucceed((): readonly string[] => []));
  const copies = yield* Effect.forEach(
    marketplaces,
    (marketplace) => {
      const plugin = path.join(cache, marketplace, scope);
      return fs.readDirectory(plugin).pipe(
        Effect.map(Arr.map((version) => path.join(plugin, version, "skills", name))),
        Effect.orElseSucceed((): readonly string[] => []),
      );
    },
    { concurrency: 1 },
  );
  return Arr.flatten(copies);
});

const candidatesOf = Effect.fn("candidatesOf")(function* candidatesOf(
  listed: Listed,
  workspace: string,
  repositories: readonly string[],
) {
  const path = yield* Path.Path;
  if (Option.isNone(listed.scope)) {
    return pipe(
      repositories,
      Arr.map((repository) => path.join(workspace, repository, ".claude", "skills", listed.name)),
    );
  }
  const scope = listed.scope.value;
  const cached = yield* cachedCopies(scope, listed.name);
  return [
    path.join(workspace, scope, ".claude", "skills", listed.name),
    path.join(workspace, "skills", "plugins", scope, "skills", listed.name),
    ...cached,
  ];
});

const directoryAmong = Effect.fn("directoryAmong")(function* directoryAmong(
  candidates: readonly string[],
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  return yield* pipe(
    candidates,
    Effect.findFirst((candidate) =>
      fs.exists(path.join(candidate, SKILL_FILE)).pipe(Effect.orElseSucceed(() => false)),
    ),
  );
});

const fieldOf = (fields: Readonly<Record<string, string>>, key: string): string =>
  Option.getOrElse(Rec.get(fields, key), () => "");

const describedBy = (
  fields: Readonly<Record<string, string>>,
): Pick<Entry, "description" | "invocable"> => ({
  description: pipe(
    [fieldOf(fields, "description"), fieldOf(fields, "when_to_use")],
    Arr.filter(Str.isNonEmpty),
    Arr.join(" "),
    (combined) => Str.takeLeft(combined, DESCRIPTION_CAP),
  ),
  invocable: fieldOf(fields, "disable-model-invocation") !== "true",
});

/** @internal */
export const entryOf = Effect.fn("entryOf")(function* entryOf(
  listed: string,
  workspace: string,
  repositories: readonly string[],
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const parsed = listedOf(listed);
  const candidates = yield* candidatesOf(parsed, workspace, repositories);
  const directory = yield* directoryAmong(candidates);
  const unread: Entry = { listed, base: parsed.name, directory, description: "", invocable: true };
  if (Option.isNone(directory)) {
    return unread;
  }
  const text = yield* fs.readFileString(path.join(directory.value, SKILL_FILE));
  return { ...unread, ...describedBy(frontmatterOf(text).fields) } satisfies Entry;
});

/** @hime5 cogload.skill-reach.sources.walk */
type Walk = Effect.Effect<
  readonly string[],
  PlatformError.PlatformError,
  FileSystem.FileSystem | Path.Path
>;

const markdownIn = (directory: string): Walk =>
  Effect.gen(function* walk() {
    const fs = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    const names = yield* fs.readDirectory(directory);
    const kept = pipe(
      names,
      Arr.filter((name) => !SKIPPED.has(name)),
      Arr.map((name) => path.join(directory, name)),
    );
    const nested = yield* Effect.forEach(
      kept,
      (file) =>
        fs.stat(file).pipe(
          Effect.flatMap((info) => {
            if (info.type === "Directory") {
              return markdownIn(file);
            }
            const markdown = pipe([file], Arr.filter(Str.endsWith(".md")));
            return Effect.succeed(markdown);
          }),
        ),
      { concurrency: 1 },
    );
    return Arr.flatten(nested);
  });

const markdownTexts = Effect.fn("markdownTexts")(function* markdownTexts(directory: string) {
  const fs = yield* FileSystem.FileSystem;
  const files = yield* markdownIn(directory);
  return yield* Effect.forEach(files, (file) => fs.readFileString(file), { concurrency: 1 });
});

const uniqueEntries = Effect.fn("uniqueEntries")(function* uniqueEntries(
  entries: readonly Entry[],
) {
  const fs = yield* FileSystem.FileSystem;
  const located = pipe(
    entries,
    Arr.map((entry) =>
      pipe(
        entry.directory,
        Option.map((directory) => ({ directory, entry })),
      ),
    ),
    Arr.getSomes,
  );
  const real = yield* Effect.forEach(
    located,
    ({ directory, entry }) =>
      fs.realPath(directory).pipe(Effect.map((resolved) => ({ directory: resolved, entry }))),
    { concurrency: 1 },
  );
  return pipe(
    real,
    Arr.dedupeWith((left, right) => left.directory === right.directory),
  );
});

/** @internal */
export const chunksOf = Effect.fn("chunksOf")(function* chunksOf(entries: readonly Entry[]) {
  const unique = yield* uniqueEntries(entries);
  const lines = yield* Effect.forEach(
    unique,
    ({ directory, entry }) =>
      markdownTexts(directory).pipe(
        Effect.map(Arr.flatMap((text) => chunkLinesOf(entry.base, text))),
      ),
    { concurrency: 1 },
  );
  return uniqueChunks(Arr.flatten(lines));
});

const textsOf = Effect.fn("textsOf")(function* textsOf(entries: readonly Entry[]) {
  const unique = yield* uniqueEntries(entries);
  return yield* Effect.forEach(
    unique,
    ({ directory, entry }) =>
      markdownTexts(directory).pipe(
        Effect.map((texts): SkillText => ({ base: entry.base, text: Arr.join(texts, "\n") })),
      ),
    { concurrency: 1 },
  );
});

const hubOf = (entries: readonly Entry[]): Option.Option<string> => {
  const hubs = pipe(
    entries,
    Arr.filter((entry) => entry.base === HUB),
    Arr.map((entry) =>
      pipe(
        entry.directory,
        Option.map((directory) => ({ directory, entry })),
      ),
    ),
    Arr.getSomes,
  );
  return pipe(
    Arr.findFirst(hubs, ({ entry }) => Str.includes(SCOPE)(entry.listed)),
    Option.orElse(() => Arr.head(hubs)),
    Option.map(({ directory }) => directory),
  );
};

const hubInlineOf = Effect.fn("hubInlineOf")(function* hubInlineOf(entries: readonly Entry[]) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const hub = hubOf(entries);
  if (Option.isNone(hub)) {
    return "";
  }
  return yield* fs.readFileString(path.join(hub.value, SKILL_FILE));
});

/** @internal */
export const contextOf = Effect.fn("contextOf")(function* contextOf(
  entries: readonly Entry[],
  budget: number,
) {
  const hubInline = yield* hubInlineOf(entries);
  const chunks: readonly Chunk[] = yield* chunksOf(entries);
  const texts = yield* textsOf(entries);
  return {
    entries,
    described: describedUnder(entries, budget),
    hubInline,
    texts,
    chunks,
    chunkIndex: indexOf(
      pipe(
        chunks,
        Arr.map((chunk) => chunk.text),
      ),
    ),
  } satisfies Context;
});
