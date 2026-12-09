import { Array as Arr, Option, pipe } from "effect";

import { field, isComment, normalized } from "#jevgrep/tree.ts";
import type { Node } from "#jevgrep/tree.ts";
import type { Range } from "#jevgrep/types.ts";

/** @hime5 cc-jev-pruner.jevgrep-python-nodes.one */
const ONE = 1;
/** @hime5 cc-jev-pruner.jevgrep-python-nodes.definitions */
const DEFINITIONS: readonly string[] = ["function_definition", "class_definition"];

export const unparenthesized = (node: Option.Option<Node>): Option.Option<Node> => {
  let current = node;
  while (Option.exists(current, (value) => value.type === "parenthesized_expression")) {
    current = pipe(
      current,
      Option.flatMap((value) =>
        pipe(
          value.namedChildren,
          Arr.findFirst((child) => child.type !== "comment"),
        ),
      ),
    );
  }
  return current;
};

export const definition = (node: Node): Option.Option<Node> => {
  if (node.type === "decorated_definition") {
    return field(node, "definition");
  }
  return Option.some(node);
};

export const isDefinition = (node: Node): boolean =>
  pipe(
    definition(node),
    Option.exists((inner) => Arr.contains(DEFINITIONS, inner.type)),
  );

export const bodyOf = (node: Node): readonly Node[] =>
  pipe(
    field(node, "body"),
    Option.map((body) =>
      pipe(
        body.namedChildren,
        Arr.filter((child) => !isComment(child)),
      ),
    ),
    Option.getOrElse((): readonly Node[] => []),
  );

export const nameOf = (node: Node): string =>
  pipe(
    field(node, "name"),
    Option.map((name) => normalized(name.text)),
    Option.getOrElse(() => ""),
  );

const lastChild = (node: Node): Option.Option<Node> =>
  pipe(
    node.children,
    Arr.filter((child) => child.type !== "comment"),
    Arr.last,
  );

export const endLineOf = (node: Node): number => {
  let last = node;
  let next = lastChild(last);
  while (Option.isSome(next)) {
    last = next.value;
    next = lastChild(last);
  }
  return last.endPosition.row + ONE;
};

const decoratedStart = (node: Node): Node => {
  const decorator = pipe(
    node.namedChildren,
    Arr.findFirst((child) => child.type === "decorator"),
  );
  const expression = unparenthesized(
    pipe(
      decorator,
      Option.flatMap((found) => Arr.head(found.namedChildren)),
    ),
  );
  return pipe(
    expression,
    Option.orElse(() => decorator),
    Option.getOrElse(() => node),
  );
};

export const startLineOf = (node: Node): number => {
  if (node.type === "decorated_definition") {
    return decoratedStart(node).startPosition.row + ONE;
  }
  return node.startPosition.row + ONE;
};

export const rangeOf = (node: Node): Range => ({
  startLine: startLineOf(node),
  endLine: endLineOf(node),
});

export const wrapperOf = (node: Node): Node =>
  pipe(
    Option.fromNullishOr(node.parent),
    Option.filter((parent) => parent.type === "decorated_definition"),
    Option.getOrElse(() => node),
  );
