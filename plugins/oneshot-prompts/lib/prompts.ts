import {
  Array as Arr,
  Effect,
  FileSystem,
  Number as Num,
  Option,
  Order,
  Path,
  Runtime,
  Schema,
  String as Str,
  pipe,
} from "effect";

/** @hime5 oneshot-prompts.lib.prompts.suffix */
const SUFFIX = ".txt";
/** @hime5 oneshot-prompts.lib.prompts.no-level */
const NO_LEVEL = 0;
/** @hime5 oneshot-prompts.lib.prompts.exit-failure */
const EXIT_FAILURE = 1;
/** @hime5 oneshot-prompts.lib.prompts.prompts-directory */
const PROMPTS_DIRECTORY = "../prompts";

/** @hime5 oneshot-prompts.lib.prompts.prompt */
export interface Prompt {
  readonly id: string;
  readonly level: number;
  readonly text: string;
}

const taggedError = Schema.TaggedError;

export class ScriptFailed extends taggedError<ScriptFailed, { readonly brand: unique symbol }>()(
  "ScriptFailed",
  { message: Schema.String },
) {
  public override readonly [Runtime.errorExitCode]: number = EXIT_FAILURE;
}

export const levelOf = (id: string): number => {
  if (id.length >= 3 && id[0] === "l" && id[2] === "-") {
    const digit = id[1] ?? "";
    if (digit >= "0" && digit <= "9") {
      return Option.getOrElse(Num.parse(digit), () => NO_LEVEL);
    }
  }
  return NO_LEVEL;
};

export const idOf = (file: string, separator: string): string => {
  const joined = pipe(Str.split(file, separator), Arr.join("/"));
  return Str.endsWith(SUFFIX)(joined) ? Str.slice(0, -SUFFIX.length)(joined) : joined;
};

const byId = Order.mapInput(Str.Order, (prompt: Prompt) => prompt.id);

const promptAt = Effect.fn("promptAt")(function* promptAt(root: string, file: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const text = yield* fs.readFileString(path.join(root, file));
  const id = idOf(file, path.sep);
  return { id, level: levelOf(id), text } satisfies Prompt;
});

/** @internal */
export const loadPrompts = Effect.fn("loadPrompts")(function* loadPrompts() {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const root = path.resolve(import.meta.dirname, PROMPTS_DIRECTORY);
  const files = yield* fs.readDirectory(root, { recursive: true });
  const texts = pipe(files, Arr.filter(Str.endsWith(".txt")));
  const prompts = yield* Effect.forEach(texts, (file) => promptAt(root, file), {
    concurrency: "unbounded",
  });
  return pipe(prompts, Arr.sortBy(byId));
});

export const findPrompt = (
  prompts: readonly Prompt[],
  id: string,
): Effect.Effect<Prompt, ScriptFailed> =>
  pipe(
    prompts,
    Arr.findFirst((prompt) => prompt.id === id),
    Effect.fromOption,
    Effect.mapError(() => ScriptFailed.make({ message: `no prompt with id ${id}` })),
  );
