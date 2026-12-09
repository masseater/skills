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

import { frontmatterOf } from "#frontmatter";

/** @hime5 cogload.related-skills.lib.docs.skill */
export interface Skill {
  readonly name: string;
  readonly description: string;
  readonly keywords: string;
  readonly body: string;
  readonly file: string;
  readonly invocable: boolean;
  readonly owner: Option.Option<string>;
}

/** @hime5 cogload.related-skills.lib.docs.skip */
export const SKIP: ReadonlySet<string> = new Set([
  ".git",
  "node_modules",
  "dist",
  "build",
  ".cache",
]);
/** @hime5 cogload.related-skills.lib.docs.skill-file */
export const SKILL_FILE = "SKILL.md";

export const keywordsOf = (fields: Readonly<Record<string, string>>): string =>
  Option.getOrElse(Rec.get(fields, "metadata.keywords"), () => "");

/** @hime5 cogload.related-skills.lib.docs.doc-directories */
const DOC_DIRECTORIES = ["usecases", "references"] as const;
/** @hime5 cogload.related-skills.lib.docs.markdown */
const MARKDOWN = ".md";

export const ownerDirectory = (owner: Skill): string =>
  Str.takeLeft(owner.file, owner.file.length - SKILL_FILE.length);

/** @hime5 cogload.related-skills.lib.docs.doc-file */
interface DocFile {
  readonly owner: Skill;
  readonly name: string;
  readonly file: string;
}

const docIn = (doc: DocFile, content: string): Option.Option<Skill> => {
  const { fields, body } = frontmatterOf(content);
  return pipe(
    Rec.get(fields, "description"),
    Option.filter(Str.isNonEmpty),
    Option.map((description): Skill => ({
      name: `${doc.owner.name}/${doc.name}`,
      description,
      keywords: keywordsOf(fields),
      body,
      file: doc.file,
      invocable: doc.owner.invocable,
      owner: Option.some(doc.owner.name),
    })),
  );
};

const isDoc =
  (sep: string) =>
  (entry: string): boolean =>
    Str.endsWith(MARKDOWN)(entry) &&
    !Str.endsWith(SKILL_FILE)(entry) &&
    !pipe(
      Str.split(sep)(entry),
      Arr.some((part) => SKIP.has(part)),
    );

const docAt = Effect.fn("docAt")(function* docAt(doc: DocFile) {
  const fs = yield* FileSystem.FileSystem;
  return yield* fs.readFileString(doc.file).pipe(
    Effect.map((content) => docIn(doc, content)),
    Effect.orElseSucceed(() => Option.none<Skill>()),
  );
});

const docsUnder = Effect.fn("docsUnder")(function* docsUnder(owner: Skill, base: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const entries = yield* fs
    .readDirectory(base, { recursive: true })
    .pipe(Effect.orElseSucceed((): string[] => []));
  const files = pipe(
    entries,
    Arr.filter(isDoc(path.sep)),
    Arr.map((entry): DocFile => ({
      owner,
      name: path.join(path.basename(base), Str.takeLeft(entry, entry.length - MARKDOWN.length)),
      file: path.join(base, entry),
    })),
  );
  const docs = yield* Effect.forEach(files, docAt, { concurrency: 1 });
  return Arr.getSomes(docs);
});

/** @internal */
export const docsOf = Effect.fn("docsOf")(function* docsOf(owner: Skill) {
  const path = yield* Path.Path;
  const found = yield* Effect.forEach(
    DOC_DIRECTORIES,
    (sub) => docsUnder(owner, path.join(ownerDirectory(owner), sub)),
    { concurrency: 1 },
  );
  return Arr.flatten(found);
});
