import { Array as Arr, Number as Num, Option, String as Str, pipe } from "effect";

import { linearized } from "#jevgrep/python-mro.ts";
import { bodyOf, definition, nameOf, rangeOf, unparenthesized } from "#jevgrep/python-nodes.ts";
import { bodyNodes, isSelf, rebindsSelf, takesSelf } from "#jevgrep/python-self.ts";
import { linesOf } from "#jevgrep/text.ts";
import { field, normalized } from "#jevgrep/tree.ts";
import type { Node } from "#jevgrep/tree.ts";
import type { Range } from "#jevgrep/types.ts";

/** @hime5 cc-jev-pruner.jevgrep-python-calls.one */
const ONE = 1;
/** @hime5 cc-jev-pruner.jevgrep-python-calls.two */
const TWO = 2;

/** @hime5 cc-jev-pruner.jevgrep-python-calls.call */
export interface Call extends Range {
  readonly caller: string;
  readonly name: string;
  readonly unknownEarlierBases: readonly string[];
  readonly ownerHeader: Range;
}

const uniqueByName = (nodes: readonly Node[]): ReadonlyMap<string, Node> => {
  const named = new Map<string, Node>();
  const duplicates = new Set<string>();
  for (const node of nodes) {
    const key = pipe(
      definition(node),
      Option.map(nameOf),
      Option.getOrElse(() => ""),
    );
    if (named.has(key)) {
      duplicates.add(key);
    }
    named.set(key, node);
  }
  for (const key of duplicates) {
    named.delete(key);
  }
  return named;
};

/** @hime5 cc-jev-pruner.jevgrep-python-calls.classes */
interface Classes {
  readonly classes: ReadonlyMap<string, Node>;
  readonly methods: ReadonlyMap<string, ReadonlyMap<string, Node>>;
  readonly bases: ReadonlyMap<string, readonly string[]>;
}

const basesOf = (node: Node): readonly string[] =>
  pipe(
    field(node, "superclasses"),
    Option.map((list) => list.namedChildren),
    Option.getOrElse((): readonly Node[] => []),
    Arr.filter((child) => child.type !== "keyword_argument" && child.type !== "comment"),
    Arr.map((child) =>
      pipe(
        unparenthesized(Option.some(child)),
        Option.map((value) => normalized(value.text)),
        Option.getOrElse(() => ""),
      ),
    ),
  );

const methodsOf = (node: Node): ReadonlyMap<string, Node> =>
  uniqueByName(
    pipe(
      bodyOf(node),
      Arr.filter((child) =>
        Option.exists(definition(child), (inner) => inner.type === "function_definition"),
      ),
    ),
  );

const classesOf = (root: Node): Classes => {
  const classes = uniqueByName(
    pipe(
      root.namedChildren,
      Arr.flatMap((node) => Option.toArray(definition(node))),
      Arr.filter((node) => node.type === "class_definition"),
    ),
  );
  const entries = Arr.fromIterable(classes);
  return {
    classes,
    methods: new Map(
      pipe(
        entries,
        Arr.map(([key, node]) => [key, methodsOf(node)] as const),
      ),
    ),
    bases: new Map(
      pipe(
        entries,
        Arr.map(([key, node]) => [key, basesOf(node)] as const),
      ),
    ),
  };
};

/** @hime5 cc-jev-pruner.jevgrep-python-calls.site */
interface Site {
  readonly owner: string;
  readonly method: string;
  readonly attribute: string;
}

const selfCall = (node: Node, ranges: readonly Range[]): Option.Option<string> => {
  const line = node.startPosition.row + ONE;
  return pipe(
    Option.some(node),
    Option.filter((call) => call.type === "call"),
    Option.flatMap((call) => unparenthesized(field(call, "function"))),
    Option.filter(
      (callee) =>
        callee.type === "attribute" && field(callee, "object").pipe(unparenthesized, isSelf),
    ),
    Option.filter(() =>
      pipe(
        ranges,
        Arr.some((range) =>
          Num.between(line, { minimum: range.startLine, maximum: range.endLine }),
        ),
      ),
    ),
    Option.flatMap((callee) => field(callee, "attribute")),
    Option.map((attribute) => normalized(attribute.text)),
  );
};

const sitesOf = (
  owner: string,
  defs: ReadonlyMap<string, Node>,
  ranges: readonly Range[],
): readonly Site[] =>
  pipe(
    Arr.fromIterable(defs),
    Arr.flatMap(([method, wrapped]) =>
      pipe(
        definition(wrapped),
        Option.filter((fn) => takesSelf(wrapped, fn)),
        Option.map(bodyNodes),
        Option.filter((nodes) => !rebindsSelf(nodes)),
        Option.map((nodes) =>
          pipe(
            nodes,
            Arr.flatMap((node) => Option.toArray(selfCall(node, ranges))),
            Arr.map((attribute) => ({ owner, method, attribute })),
          ),
        ),
        Option.getOrElse((): readonly Site[] => []),
      ),
    ),
  );

/** @hime5 cc-jev-pruner.jevgrep-python-calls.resolution */
interface Resolution {
  readonly classes: Classes;
  readonly ranges: readonly Range[];
  readonly lines: readonly string[];
}

const commentedStart = (lines: readonly string[], start: number): number => {
  let line = start;
  while (
    line > ONE &&
    pipe(
      Arr.get(lines, line - TWO),
      Option.exists((text) => Str.startsWith("#")(Str.trimStart(text))),
    )
  ) {
    line -= ONE;
  }
  return line;
};

const contains = (ranges: readonly Range[], range: Range): boolean =>
  pipe(
    ranges,
    Arr.some((outer) => outer.startLine <= range.startLine && outer.endLine >= range.endLine),
  );

const headerOf = (node: Node): Range => ({
  startLine: node.startPosition.row + ONE,
  endLine: pipe(
    Arr.head(bodyOf(node)),
    Option.map((first) => first.startPosition.row),
    Option.getOrElse(() => node.endPosition.row + ONE),
  ),
});

/** @hime5 cc-jev-pruner.jevgrep-python-calls.found */
interface Found {
  readonly ancestor: string;
  readonly target: Node;
  readonly owner: Node;
  readonly unknown: readonly string[];
}

const foundCall = (resolution: Resolution, site: Site, found: Found): Option.Option<Call> => {
  const range = rangeOf(found.target);
  const targetName = pipe(
    definition(found.target),
    Option.map(nameOf),
    Option.getOrElse(() => ""),
  );
  if (found.ancestor === site.owner || contains(resolution.ranges, range)) {
    return Option.none();
  }
  return Option.some({
    caller: `${site.owner}.${site.method}`,
    name: `${found.ancestor}.${targetName}`,
    startLine: commentedStart(resolution.lines, range.startLine),
    endLine: range.endLine,
    unknownEarlierBases: found.unknown,
    ownerHeader: headerOf(found.owner),
  });
};

const firstDefining = (
  classes: Classes,
  order: readonly string[],
  attribute: string,
): Option.Option<Found> => {
  const unknown: string[] = [];
  for (const ancestor of order) {
    const owner = Option.fromUndefinedOr(classes.classes.get(ancestor));
    const target = pipe(
      Option.fromUndefinedOr(classes.methods.get(ancestor)),
      Option.flatMap((methods) => Option.fromUndefinedOr(methods.get(attribute))),
    );
    if (Option.isNone(owner)) {
      unknown.push(ancestor);
    } else if (Option.isSome(target)) {
      return Option.some({
        ancestor,
        target: target.value,
        owner: owner.value,
        unknown: [...unknown],
      });
    }
  }
  return Option.none();
};

const identityOf = (call: Call): string => Arr.join([call.caller, call.name], " -> ");

const callsAt = (resolution: Resolution, sites: readonly Site[]): Option.Option<readonly Call[]> =>
  pipe(
    sites,
    Arr.map((site) =>
      pipe(
        linearized(resolution.classes.bases, site.owner, new Set()),
        Option.map((order) =>
          pipe(
            firstDefining(resolution.classes, order, site.attribute),
            Option.flatMap((found) => foundCall(resolution, site, found)),
            Option.toArray,
          ),
        ),
      ),
    ),
    Option.all,
    Option.map(Arr.flatten),
    Option.map(Arr.dedupeWith((left, right) => identityOf(left) === identityOf(right))),
  );

export const pythonCalls = (
  root: Node,
  source: string,
  ranges: readonly Range[],
): readonly Call[] => {
  const classes = classesOf(root);
  const resolution: Resolution = { classes, ranges, lines: linesOf(source) };
  const sites = pipe(
    Arr.fromIterable(classes.methods),
    Arr.flatMap(([owner, defs]) => sitesOf(owner, defs, ranges)),
  );
  return Option.getOrElse(callsAt(resolution, sites), () => []);
};
