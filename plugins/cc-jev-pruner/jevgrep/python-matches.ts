import { Array as Arr, Option, Order, String as Str, pipe } from "effect";

import {
  bodyOf,
  endLineOf,
  nameOf,
  startLineOf,
  unparenthesized,
  wrapperOf,
} from "#jevgrep/python-nodes.ts";
import { normalized, walkNodes } from "#jevgrep/tree.ts";
import type { Node } from "#jevgrep/tree.ts";
import type { Range } from "#jevgrep/types.ts";

/** @hime5 cc-jev-pruner.jevgrep-python-matches.one */
const ONE = 1;
/** @hime5 cc-jev-pruner.jevgrep-python-matches.declarations */
const DECLARATIONS: readonly string[] = ["class_definition", "function_definition"];

/** @hime5 cc-jev-pruner.jevgrep-python-matches.match */
export interface Match {
  readonly start: number;
  readonly end: number;
  readonly context: Option.Option<Range>;
  readonly headerEnd: number;
  readonly headerLine: number;
  readonly headerColumnEnd: number;
  readonly bodyStart: number;
  readonly bodyColumn: number;
}

export const queryTokens = (query: string): ReadonlySet<string> => {
  const found = pipe(
    normalized(query),
    Str.match(/[_\p{ID_Start}][_\p{ID_Continue}]*/gu),
    Option.map((tokens) => Arr.fromIterable(tokens)),
    Option.getOrElse((): readonly string[] => []),
  );
  return new Set(found);
};

const isDocstring = (statement: Node): boolean => {
  const expression = unparenthesized(
    pipe(
      Option.some(statement),
      Option.filter((node) => node.type === "expression_statement"),
      Option.flatMap((node) => Arr.head(node.namedChildren)),
    ),
  );
  const strings = pipe(
    expression,
    Option.map((node) => {
      if (node.type === "concatenated_string") {
        return pipe(
          node.namedChildren,
          Arr.filter((child) => child.type === "string"),
        );
      }
      return [node];
    }),
    Option.getOrElse((): readonly Node[] => []),
  );
  return (
    Arr.isReadonlyArrayNonEmpty(strings) &&
    pipe(
      strings,
      Arr.every((node) => node.type === "string" && !/^[rub]*[fb]/iu.test(node.text)),
    )
  );
};

const enclosingClass = (node: Node): Option.Option<Node> => {
  let owner = Option.fromNullishOr(node.parent);
  while (Option.exists(owner, (value) => value.type !== "class_definition")) {
    owner = pipe(
      owner,
      Option.flatMap((value) => Option.fromNullishOr(value.parent)),
    );
  }
  return owner;
};

const classContext = (node: Node): Option.Option<Range> =>
  pipe(
    enclosingClass(node),
    Option.flatMap((owner) =>
      pipe(
        Arr.head(bodyOf(owner)),
        Option.map((first) => ({
          startLine: startLineOf(wrapperOf(owner)),
          endLine: first.startPosition.row,
        })),
      ),
    ),
  );

const matchOf = (node: Node, statements: readonly [Node, ...Node[]]): Match => {
  const first = Arr.headNonEmpty(statements);
  const implementation = pipe(
    Arr.get(statements, ONE),
    Option.filter(() => isDocstring(first)),
    Option.getOrElse(() => first),
  );
  const sameRow =
    implementation !== first && implementation.startPosition.row === first.startPosition.row;
  return {
    start: startLineOf(wrapperOf(node)),
    end: endLineOf(node),
    context: classContext(node),
    headerEnd: first.startPosition.row,
    headerLine: node.startPosition.row + ONE,
    headerColumnEnd:
      Number(first.startPosition.row === node.startPosition.row) * first.startPosition.column,
    bodyStart: implementation.startPosition.row + ONE,
    bodyColumn: Number(sameRow) * implementation.startPosition.column,
  };
};

const byPosition: Order.Order<Match> = Order.combineAll([
  Order.mapInput(Order.Number, (match: Match) => match.start),
  Order.mapInput(Order.Number, (match: Match) => match.end),
]);

export const previewMatches = (root: Node, tokens: ReadonlySet<string>): readonly Match[] =>
  pipe(
    walkNodes(root),
    Arr.filter((node) => Arr.contains(DECLARATIONS, node.type) && tokens.has(nameOf(node))),
    Arr.flatMap((node) => {
      const statements = bodyOf(node);
      if (!Arr.isReadonlyArrayNonEmpty(statements)) {
        return [];
      }
      return [matchOf(node, statements)];
    }),
    Arr.sortBy(byPosition),
  );
