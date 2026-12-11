import { Array as Arr, Option, String as Str, pipe } from "effect";

import { choose } from "#hooks/index.ts";
import type { NamedRange } from "#jevgrep/python-units.ts";
import { field, fieldText, isComment, rowRange, walkNodes } from "#jevgrep/tree.ts";
import type { Node } from "#jevgrep/tree.ts";
import type { Range } from "#jevgrep/types.ts";

/** @hime5 cc-jev-pruner.jevgrep-declarations.one */
const ONE = 1;
/** @hime5 cc-jev-pruner.jevgrep-declarations.go-lists */
const GO_LISTS: readonly string[] = ["type_declaration", "var_declaration", "const_declaration"];
/** @hime5 cc-jev-pruner.jevgrep-declarations.name-types */
const NAME_TYPES: readonly string[] = ["identifier", "type_identifier"];
/** @hime5 cc-jev-pruner.jevgrep-declarations.attributes */
const ATTRIBUTES: readonly string[] = ["attribute_item", "inner_attribute_item"];
/** @hime5 cc-jev-pruner.jevgrep-declarations.containers */
const CONTAINERS: readonly string[] = ["impl_item", "trait_item", "mod_item", "foreign_mod_item"];

/** @hime5 cc-jev-pruner.jevgrep-declarations.declarations */
export interface Declarations {
  readonly units: readonly NamedRange[];
  readonly comments: readonly Range[];
}

export const commentsOf = (root: Node): readonly Range[] =>
  pipe(walkNodes(root), Arr.filter(isComment), Arr.map(rowRange));

const stripPointer = (text: string): string => {
  if (Str.startsWith("*")(text)) {
    return Str.slice(ONE)(text);
  }
  return text;
};

const receiverOwner = (node: Node): Option.Option<string> =>
  pipe(
    field(node, "receiver"),
    Option.flatMap((receiver) =>
      pipe(
        receiver.namedChildren,
        Arr.findFirst((child) => child.type === "parameter_declaration"),
      ),
    ),
    Option.flatMap((parameter) => fieldText(parameter, "type")),
    Option.map(stripPointer),
    Option.filter(Str.isNonEmpty),
  );

const specNames = (node: Node): string =>
  pipe(
    node.namedChildren,
    Arr.flatMap((child) => choose(child.type === "var_spec_list", child.namedChildren, [child])),
    Arr.flatMap((spec) =>
      pipe(
        spec.childrenForFieldName("name"),
        Arr.filter((child) => Arr.contains(NAME_TYPES, child.type)),
        Arr.map((child) => child.text),
      ),
    ),
    Arr.join(", "),
  );

const goName = (node: Node): string => {
  const base = Option.getOrElse(fieldText(node, "name"), () => node.type);
  if (node.type === "method_declaration") {
    return pipe(
      receiverOwner(node),
      Option.map((owner) => `${owner}.${base}`),
      Option.getOrElse(() => base),
    );
  }
  if (Arr.contains(GO_LISTS, node.type)) {
    return pipe(
      specNames(node),
      Option.liftPredicate(Str.isNonEmpty),
      Option.getOrElse(() => node.type),
    );
  }
  if (node.type === "package_clause") {
    return pipe(
      node.namedChildren,
      Arr.findFirst((child) => child.type === "package_identifier"),
      Option.map((child) => `package ${child.text}`),
      Option.getOrElse(() => base),
    );
  }
  return base;
};

export const goDeclarations = (root: Node): Declarations => ({
  comments: commentsOf(root),
  units: pipe(
    root.namedChildren,
    Arr.filter((node) => !isComment(node)),
    Arr.map((node) => ({ name: goName(node), ...rowRange(node), ownerHeaders: [] })),
  ),
});

const isAttribute = (node: Node): boolean => Arr.contains(ATTRIBUTES, node.type);

const trailingComment = (previous: Node): boolean =>
  pipe(
    Option.fromNullishOr(previous.previousNamedSibling),
    Option.exists(
      (before) =>
        isComment(previous) &&
        !isComment(before) &&
        before.type !== "attribute_item" &&
        before.endPosition.row === previous.startPosition.row,
    ),
  );

const extendsStart = (sibling: Node): boolean =>
  (sibling.type === "attribute_item" || isComment(sibling)) && !trailingComment(sibling);

const attributedStart = (node: Node): number => {
  let start = node;
  let previous = pipe(
    Option.fromNullishOr(start.previousNamedSibling),
    Option.filter(extendsStart),
  );
  while (Option.isSome(previous)) {
    start = previous.value;
    previous = pipe(Option.fromNullishOr(start.previousNamedSibling), Option.filter(extendsStart));
  }
  return rowRange(start).startLine;
};

/** @hime5 cc-jev-pruner.jevgrep-declarations.scope */
interface Scope {
  readonly prefix: string;
  readonly headers: readonly Range[];
}

const ownerName = (node: Node): string =>
  pipe(
    fieldText(node, "name"),
    Option.orElse(() => fieldText(node, "type")),
    Option.orElse(() => fieldText(node, "macro")),
    Option.filter(Str.isNonEmpty),
    Option.getOrElse(() => node.type),
  );

const containerBody = (node: Node): Option.Option<Node> =>
  pipe(
    Option.some(node),
    Option.filter((value) => Arr.contains(CONTAINERS, value.type)),
    Option.flatMap((value) => field(value, "body")),
    Option.filter((body) =>
      pipe(
        body.namedChildren,
        Arr.some((child) => !isComment(child) && !isAttribute(child)),
      ),
    ),
  );

/** @hime5 cc-jev-pruner.jevgrep-declarations.item */
type Item =
  | { readonly kind: "unit"; readonly unit: NamedRange }
  | { readonly kind: "nodes"; readonly nodes: readonly Node[]; readonly scope: Scope };

const containerItems = (node: Node, body: Node, scope: Scope): readonly Item[] => {
  const owner = ownerName(node);
  const header = { startLine: attributedStart(node), endLine: body.startPosition.row + ONE };
  const headers = [...scope.headers, header];
  const prefix = choose(node.type === "foreign_mod_item", scope.prefix, `${scope.prefix}${owner}.`);
  return [
    {
      kind: "unit",
      unit: { name: `${scope.prefix}${owner}.context`, ...header, ownerHeaders: headers },
    },
    { kind: "nodes", nodes: body.namedChildren, scope: { prefix, headers } },
  ];
};

const nodeItems = (node: Node, scope: Scope): readonly Item[] =>
  Option.match(containerBody(node), {
    onSome: (body) => containerItems(node, body, scope),
    onNone: () => [
      {
        kind: "unit",
        unit: {
          name: `${scope.prefix}${ownerName(node)}`,
          ...rowRange(node),
          startLine: attributedStart(node),
          ownerHeaders: scope.headers,
        },
      },
    ],
  });

const levelItems = (nodes: readonly Node[], outer: Scope): readonly Item[] => {
  const headers = [
    ...outer.headers,
    ...pipe(
      nodes,
      Arr.filter((node) => node.type === "inner_attribute_item"),
      Arr.map(rowRange),
    ),
  ];
  const scope = { prefix: outer.prefix, headers };
  return pipe(
    nodes,
    Arr.filter((node) => !isComment(node) && !isAttribute(node)),
    Arr.flatMap((node) => nodeItems(node, scope)),
  );
};

export const rustDeclarations = (root: Node): Declarations => {
  const stack: Item[] = [
    { kind: "nodes", nodes: root.namedChildren, scope: { prefix: "", headers: [] } },
  ];
  const units: NamedRange[] = [];
  while (Arr.isReadonlyArrayNonEmpty(stack)) {
    for (const item of Option.toArray(Option.fromUndefinedOr(stack.pop()))) {
      if (item.kind === "unit") {
        units.push(item.unit);
      } else {
        stack.push(...Arr.reverse(levelItems(item.nodes, item.scope)));
      }
    }
  }
  return { units, comments: commentsOf(root) };
};
