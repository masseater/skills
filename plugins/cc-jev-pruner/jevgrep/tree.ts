import { fileURLToPath } from "node:url";

import { Array as Arr, Context, Effect, Layer, Option, String as Str, pipe } from "effect";
import { Language, Parser } from "web-tree-sitter";
import type { Node } from "web-tree-sitter";

import type { Mode, Range } from "#jevgrep/types.ts";

export type { Language, Node } from "web-tree-sitter";

export type LanguageName = Exclude<Mode, "typescript" | "text">;

/** @hime5 cc-jev-pruner.jevgrep-tree.one */
const ONE = 1;
/** @hime5 cc-jev-pruner.jevgrep-tree.none */
const NONE = 0;

export const field = (node: Node, name: string): Option.Option<Node> =>
  Option.fromNullishOr(node.childForFieldName(name));

export const isComment = (node: Node): boolean =>
  node.type === "comment" || Str.endsWith("_comment")(node.type);

export const normalized = (text: string): string => Str.normalize("NFKC")(text);

export const fieldText = (node: Node, name: string): Option.Option<string> =>
  pipe(
    field(node, name),
    Option.map((child) => child.text),
  );

export const rowRange = (node: Node): Range => ({
  startLine: node.startPosition.row + ONE,
  endLine: node.endPosition.row + Number(node.endPosition.column > NONE),
});

export const walkNodes = (root: Node): readonly Node[] => {
  const visited: Node[] = [];
  const stack: Node[] = [root];
  while (Arr.isReadonlyArrayNonEmpty(stack)) {
    for (const next of Option.toArray(Option.fromUndefinedOr(stack.pop()))) {
      visited.push(next);
      stack.push(...Arr.reverse(next.namedChildren));
    }
  }
  return visited;
};

/** @hime5 cc-jev-pruner.jevgrep-tree.parsers-shape */
export interface ParsersShape {
  readonly parse: <Value>(
    language: LanguageName,
    source: string,
    read: (root: Node, language: Language) => Option.Option<Value>,
  ) => Effect.Effect<Option.Option<Value>>;
}

export class Parsers extends Context.Service<Parsers, ParsersShape>()(
  "cc-jev-pruner/jevgrep/tree/Parsers",
) {}

const WASM: Readonly<Record<LanguageName, () => string>> = {
  python: () => fileURLToPath(import.meta.resolve("tree-sitter-python/tree-sitter-python.wasm")),
  go: () => fileURLToPath(import.meta.resolve("tree-sitter-go/tree-sitter-go.wasm")),
  rust: () => fileURLToPath(import.meta.resolve("tree-sitter-rust/tree-sitter-rust.wasm")),
};

const wasmOf = (language: LanguageName): string => WASM[language]();

const loader = Effect.fn("loader")(function* loader(language: LanguageName) {
  return yield* Effect.cached(Effect.promise(() => Language.load(wasmOf(language))));
});

const parsedWith = <Value>(
  language: Language,
  source: string,
  read: (root: Node, language: Language) => Option.Option<Value>,
): Option.Option<Value> => {
  const parser = new Parser();
  try {
    parser.setLanguage(language);
    const tree = Option.fromNullishOr(parser.parse(source));
    try {
      return pipe(
        tree,
        Option.filter((parsed) => !parsed.rootNode.hasError),
        Option.flatMap((parsed) => read(parsed.rootNode, language)),
      );
    } finally {
      for (const parsed of Option.toArray(tree)) {
        parsed.delete();
      }
    }
  } finally {
    parser.delete();
  }
};

/** @hime5 cc-jev-pruner.jevgrep-tree.parsers-live */
export const ParsersLive = Layer.effect(Parsers)(
  Effect.gen(function* parsersLive() {
    yield* Effect.promise(() => Parser.init());
    const languages = {
      python: yield* loader("python"),
      go: yield* loader("go"),
      rust: yield* loader("rust"),
    };
    return {
      parse: <Value>(
        language: LanguageName,
        source: string,
        read: (root: Node, loaded: Language) => Option.Option<Value>,
      ): Effect.Effect<Option.Option<Value>> =>
        languages[language].pipe(Effect.map((loaded) => parsedWith(loaded, source, read))),
    } satisfies ParsersShape;
  }),
);
