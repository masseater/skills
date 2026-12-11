import { Array as Arr, Effect, FileSystem, Option, Path, String as Str, pipe } from "effect";

import { existing, readText } from "./files.ts";
import { repositoryOf } from "./repository.ts";
import type { Repository } from "./repository.ts";
import { configDir } from "./scratch.ts";

/** @hime5 cc-jev-teacher.hooks-lib-document-state.prose-extensions */
const PROSE_EXTENSIONS: ReadonlySet<string> = new Set([".md", ".mdx", ".markdown", ".txt"]);
/** @hime5 cc-jev-teacher.hooks-lib-document-state.installed */
const INSTALLED = ["skills/*/SKILL.md", "plugins/cache/*/*/*/skills/*/SKILL.md"];
/** @hime5 cc-jev-teacher.hooks-lib-document-state.limit */
const LIMIT = 12_000;
/** @hime5 cc-jev-teacher.hooks-lib-document-state.first */
const FIRST = 0;
/** @hime5 cc-jev-teacher.hooks-lib-document-state.one */
const ONE = 1;
/** @hime5 cc-jev-teacher.hooks-lib-document-state.two */
const TWO = 2;
/** @hime5 cc-jev-teacher.hooks-lib-document-state.three */
const THREE = 3;
/** @hime5 cc-jev-teacher.hooks-lib-document-state.sequential */
const sequential = { concurrency: 1 } as const;

export const basenameOf = (filePath: string): string =>
  pipe(
    filePath,
    Str.replaceAll("\\", "/"),
    Str.split("/"),
    Arr.last,
    Option.getOrElse(() => ""),
  );

export const extensionOf = (filePath: string): string => {
  const name = basenameOf(filePath);
  return pipe(
    Str.lastIndexOf(".")(name),
    Option.filter((dot) => dot > FIRST),
    Option.map((dot) => Str.slice(dot)(name)),
    Option.getOrElse(() => ""),
  );
};

export const isProseFile = (filePath: string): boolean => {
  const ext = Str.toLowerCase(extensionOf(filePath));
  return PROSE_EXTENSIONS.has(ext);
};

const clipped = (text: string): string => Str.slice(FIRST, LIMIT)(text);

const skillNameOf = (file: string): readonly string[] => {
  const segments = pipe(
    file,
    Str.replaceAll("\\", "/"),
    Str.split("/"),
    Arr.filter(Str.isNonEmpty),
  );
  if (
    segments.length >= THREE &&
    segments.at(-THREE) === "skills" &&
    segments.at(-ONE) === "SKILL.md"
  ) {
    return Option.fromNullishOr(segments.at(-TWO)).pipe(
      Option.filter(Str.isNonEmpty),
      Option.toArray,
    );
  }
  return [];
};

const skillsOf = Effect.fn("skillsOf")(function* skillsOf(repositoryFiles: readonly string[]) {
  const fs = yield* FileSystem.FileSystem;
  const root = yield* configDir;
  const installed = yield* fs
    .glob(INSTALLED, { root })
    .pipe(Effect.orElseSucceed((): readonly string[] => []));
  return pipe(
    [...repositoryFiles, ...installed],
    Arr.flatMap(skillNameOf),
    Arr.dedupe,
    Arr.join("\n"),
  );
});

const directoriesOf = (file: string): readonly string[] =>
  pipe(
    Str.split("/")(file),
    Arr.dropRight(ONE),
    Arr.scan("", (prefix, segment) => `${prefix}${segment}/`),
    Arr.drop(ONE),
  );

/** @hime5 cc-jev-teacher.hooks-lib-document-state.mentioning */
interface Mentioning {
  readonly root: string;
  readonly from: string;
  readonly document: string;
}

const stripTrailingSlash = (entry: string): string => {
  if (Str.endsWith("/")(entry)) {
    return Str.slice(FIRST, -ONE)(entry);
  }
  return entry;
};

const mentionOf = (path: Path.Path, mentioning: Mentioning, entry: string): readonly string[] => {
  const bare = stripTrailingSlash(entry);
  const fromDocument = path.relative(mentioning.from, path.join(mentioning.root, bare));
  const relative =
    Str.isNonEmpty(fromDocument) &&
    fromDocument !== bare &&
    Str.includes(fromDocument)(mentioning.document);
  if (relative) {
    return [`${entry} (${fromDocument}${Str.slice(bare.length)(entry)} from the document)`];
  }
  const named =
    !Str.endsWith("/")(entry) && Str.includes(path.basename(entry))(mentioning.document);
  if (Str.includes(bare)(mentioning.document) || named) {
    return [entry];
  }
  return [];
};

const mentionedOf = Effect.fn("mentionedOf")(function* mentionedOf(
  repository: Repository,
  file: string,
  document: string,
) {
  const path = yield* Path.Path;
  const mentioning = { root: repository.root, from: path.dirname(file), document };
  return pipe(
    [...repository.files, ...pipe(repository.files, Arr.flatMap(directoriesOf))],
    Arr.dedupe,
    Arr.flatMap((entry) => mentionOf(path, mentioning, entry)),
    Arr.join("\n"),
    clipped,
  );
});

const repositoryFor = Effect.fn("repositoryFor")(function* repositoryFor(
  file: string,
  isSkill: boolean,
) {
  const path = yield* Path.Path;
  const fs = yield* FileSystem.FileSystem;
  const found = yield* repositoryOf(file);
  if (Option.isSome(found)) {
    return found.value;
  }
  const root = path.dirname(file);
  if (!isSkill) {
    return { root, files: [] } satisfies Repository;
  }
  const files = yield* fs
    .readDirectory(root, { recursive: true })
    .pipe(Effect.orElseSucceed((): readonly string[] => []));
  return { root, files } satisfies Repository;
});

const realOf = Effect.fn("realOf")(function* realOf(file: string) {
  const fs = yield* FileSystem.FileSystem;
  return yield* fs.realPath(file).pipe(Effect.orElseSucceed(() => file));
});

const otherSection = Effect.fn("otherSection")(function* otherSection(
  repository: Repository,
  real: string,
  file: string,
) {
  const path = yield* Path.Path;
  const absolute = path.join(repository.root, file);
  const present = yield* existing(absolute);
  if (!isProseFile(absolute) || !present) {
    return [];
  }
  const resolved = yield* realOf(absolute);
  if (resolved === real) {
    return [];
  }
  const text = yield* readText(absolute);
  return [`# ${file}\n${text}`];
});

const otherDocuments = Effect.fn("otherDocuments")(function* otherDocuments(
  repository: Repository,
  file: string,
) {
  const real = yield* realOf(file);
  const sections = yield* Effect.forEach(
    repository.files,
    (other) => otherSection(repository, real, other),
    sequential,
  );
  return pipe(Arr.flatten(sections), Arr.join("\n\n"), clipped);
});

/** @internal */
export const documentStateOf = Effect.fn("documentStateOf")(function* documentStateOf(
  file: string,
  isSkill: boolean,
) {
  const path = yield* Path.Path;
  const text = yield* readText(file);
  const document = clipped(text);
  const repository = yield* repositoryFor(file, isSkill);
  return {
    file: path.relative(repository.root, file),
    document,
    repository_files: yield* mentionedOf(repository, file, document),
    available_skills: yield* skillsOf(repository.files),
    other_documents: yield* otherDocuments(repository, file),
  };
});
