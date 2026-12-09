import { Array as Arr, Option, String as Str, pipe } from "effect";

import { field, normalized, walkNodes } from "#jevgrep/tree.ts";
import type { Node } from "#jevgrep/tree.ts";

/** @hime5 cc-jev-pruner.jevgrep-python-self.nested */
const NESTED: readonly string[] = [
  "function_definition",
  "class_definition",
  "lambda",
  "decorated_definition",
];
/** @hime5 cc-jev-pruner.jevgrep-python-self.bindings */
const BINDINGS: readonly string[] = [
  "assignment",
  "augmented_assignment",
  "named_expression",
  "for_statement",
  "for_in_clause",
  "as_pattern",
  "aliased_import",
];

export const isSelf = (node: Option.Option<Node>): boolean =>
  Option.exists(node, (value) => normalized(value.text) === "self");

export const bodyNodes = (fn: Node): readonly Node[] => {
  const found: Node[] = [];
  const stack: Node[] = [fn];
  while (Arr.isReadonlyArrayNonEmpty(stack)) {
    for (const node of Option.toArray(Option.fromUndefinedOr(stack.pop()))) {
      found.push(node);
      stack.push(
        ...pipe(
          node.namedChildren,
          Arr.filter((child) => !Arr.contains(NESTED, child.type)),
          Arr.reverse,
        ),
      );
    }
  }
  return found;
};

const assignsSelf = (target: Option.Option<Node>): boolean =>
  Option.exists(target, (node) => {
    if (node.type === "identifier") {
      return normalized(node.text) === "self";
    }
    if (node.type === "attribute" || node.type === "subscript") {
      return false;
    }
    return pipe(
      node.namedChildren,
      Arr.some((child) => assignsSelf(Option.some(child))),
    );
  });

const importsSelf = (node: Node): boolean => {
  if (node.type === "import_statement") {
    return pipe(
      node.namedChildren,
      Arr.some(
        (child) =>
          child.type === "dotted_name" &&
          pipe(Str.split(".")(child.text), Arr.headNonEmpty, normalized) === "self",
      ),
    );
  }
  return (
    node.type === "import_from_statement" &&
    pipe(
      node.childrenForFieldName("name"),
      Arr.some((child) => child.type === "dotted_name" && normalized(child.text) === "self"),
    )
  );
};

const matchesSelf = (node: Node): boolean =>
  node.type === "case_pattern" &&
  pipe(
    walkNodes(node),
    Arr.some((child) => child.type === "identifier" && normalized(child.text) === "self"),
  );

const bindingTarget = (node: Node): Option.Option<Node> =>
  pipe(
    field(node, "alias"),
    Option.orElse(() => field(node, "left")),
    Option.orElse(() => field(node, "name")),
  );

export const rebindsSelf = (nodes: readonly Node[]): boolean =>
  pipe(
    nodes,
    Arr.some(
      (node) =>
        matchesSelf(node) ||
        importsSelf(node) ||
        (Arr.contains(BINDINGS, node.type) && assignsSelf(bindingTarget(node))),
    ),
  );

const firstParameter = (fn: Node): Option.Option<Node> =>
  pipe(
    field(fn, "parameters"),
    Option.flatMap((parameters) =>
      pipe(
        parameters.namedChildren,
        Arr.findFirst((child) => child.type !== "comment"),
      ),
    ),
  );

const parameterName = (first: Node): Option.Option<Node> => {
  if (first.type === "identifier") {
    return Option.some(first);
  }
  return pipe(
    field(first, "name"),
    Option.orElse(() =>
      pipe(
        first.namedChildren,
        Arr.findFirst((child) => child.type === "identifier"),
      ),
    ),
  );
};

export const takesSelf = (wrapped: Node, fn: Node): boolean =>
  wrapped.type !== "decorated_definition" &&
  Option.exists(
    firstParameter(fn),
    (first) => !Str.startsWith("*")(first.text) && isSelf(parameterName(first)),
  );
