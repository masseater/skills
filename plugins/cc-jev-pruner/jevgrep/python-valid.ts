import { Array as Arr, Option, Record as Rec, String as Str, pipe } from "effect";
import { Query } from "web-tree-sitter";

import { bodyOf, unparenthesized } from "#jevgrep/python-nodes.ts";
import { field } from "#jevgrep/tree.ts";
import type { Language, Node } from "#jevgrep/tree.ts";

/** @hime5 cc-jev-pruner.jevgrep-python-valid.one */
const ONE = 1;

/** @hime5 cc-jev-pruner.jevgrep-python-valid.checks */
const CHECKS = `[
  (exec_statement) (print_statement) (except_clause) (raise_statement) (for_in_clause)
  (concatenated_string) (function_definition) (class_definition) (integer)
  (comparison_operator) (string_start) (string) (parameters) (lambda_parameters) (delete_statement)
] @check`;

/** @hime5 cc-jev-pruner.jevgrep-python-valid.deletable */
const DELETABLE: readonly string[] = [
  "identifier",
  "attribute",
  "subscript",
  "expression_list",
  "tuple",
  "list",
];

const firstNamedType = (node: Node): Option.Option<string> =>
  pipe(
    Arr.head(node.namedChildren),
    Option.map((child) => child.type),
  );

const mixedBytes = (node: Node): boolean =>
  pipe(
    node.namedChildren,
    Arr.filter((child) => child.type === "string"),
    Arr.map((child) => /^[ru]*b/iu.test(child.text)),
    Arr.dedupe,
  ).length > ONE;

const tupleParameter = (node: Node): boolean =>
  pipe(
    node.namedChildren,
    Arr.some(
      (child) =>
        child.type === "tuple_pattern" ||
        Option.exists(field(child, "name"), (name) => name.type === "tuple_pattern"),
    ),
  );

const badDelete = (node: Node): boolean =>
  pipe(
    node.namedChildren,
    Arr.some(
      (child) =>
        !Option.some(child).pipe(
          unparenthesized,
          Option.exists((target) => Arr.contains(DELETABLE, target.type)),
        ),
    ),
  );

const badInteger = (text: string): boolean =>
  Str.endsWith("l")(Str.toLowerCase(text)) || /^0[0-9_]*[1-9][0-9_]*$/u.test(text);

const hasInvalidStringPrefix = (text: string): boolean => {
  const lower = Str.toLowerCase(text);
  return Str.startsWith("ur")(lower) || Str.startsWith("ru")(lower);
};

const INVALID: Readonly<Record<string, (node: Node) => boolean>> = {
  exec_statement: () => true,
  print_statement: (node) => !Option.contains(firstNamedType(node), "chevron"),
  except_clause: (node) => node.childrenForFieldName("value").length > ONE,
  raise_statement: (node) => Option.contains(firstNamedType(node), "expression_list"),
  for_in_clause: (node) => node.childrenForFieldName("right").length > ONE,
  concatenated_string: mixedBytes,
  function_definition: (node) => Arr.isReadonlyArrayEmpty(bodyOf(node)),
  class_definition: (node) => Arr.isReadonlyArrayEmpty(bodyOf(node)),
  integer: (node) => badInteger(node.text),
  comparison_operator: (node) =>
    pipe(
      node.children,
      Arr.some((child) => child.text === "<>"),
    ),
  string_start: (node) => hasInvalidStringPrefix(node.text),
  string: (node) => Str.startsWith("`")(node.text),
  parameters: tupleParameter,
  lambda_parameters: tupleParameter,
  delete_statement: badDelete,
};

const invalid = (node: Node): boolean =>
  pipe(
    Rec.get(INVALID, node.type),
    Option.exists((check) => check(node)),
  );

export const validPython = (root: Node, language: Language): boolean => {
  const query = new Query(language, CHECKS);
  try {
    return !pipe(
      query.captures(root),
      Arr.some((capture) => invalid(capture.node)),
    );
  } finally {
    query.delete();
  }
};
