import { Array as Arr, Number as Num, Option, Order, pipe } from "effect";
import type { ListItem, Node, Parent } from "mdast";
import { fromMarkdown } from "mdast-util-from-markdown";
import { toString } from "mdast-util-to-string";

import { markersMatch } from "./reach.ts";
import type { Channel, Context, ReachCase, Verdict } from "./reach.ts";
import { rankOf, scoresOf } from "./retrieval.ts";

/** @hime5 cogload.skill-reach.evaluate.top */
export const TOP = 3;

/** @hime5 cogload.skill-reach.evaluate.bullet */
interface Bullet {
  readonly text: string;
  readonly names: readonly string[];
}

const isParent = (node: Node): node is Parent => "children" in node;

const codeNamesInNode = (node: Node, known: ReadonlySet<string>): readonly string[] => {
  const found: string[] = [];
  const visit = (current: Node): void => {
    if (current.type === "inlineCode" && "value" in current && typeof current.value === "string") {
      if (known.has(current.value)) {
        found.push(current.value);
      }
      return;
    }
    if (isParent(current)) {
      for (const child of current.children) {
        visit(child);
      }
    }
  };
  visit(node);
  return found;
};

const bulletsFromList = (
  heading: string,
  items: readonly ListItem[],
  known: ReadonlySet<string>,
): readonly Bullet[] =>
  pipe(
    items,
    Arr.map((item) => {
      const names = codeNamesInNode(item, known);
      if (Arr.isReadonlyArrayNonEmpty(names)) {
        return Option.some<Bullet>({ text: `${heading} ${toString(item)}`, names });
      }
      return Option.none<Bullet>();
    }),
    Arr.getSomes,
  );

const hubBullets = (hubText: string, known: ReadonlySet<string>): readonly Bullet[] => {
  const tree = fromMarkdown(hubText);
  let heading = "";
  const bullets: Bullet[] = [];
  for (const node of tree.children) {
    if (node.type === "heading") {
      heading = toString(node);
    } else if (node.type === "list" && node.ordered !== true) {
      bullets.push(...bulletsFromList(heading, node.children, known));
    }
  }
  return bullets;
};

const smallest = (values: readonly number[]): Option.Option<number> =>
  Arr.match(values, {
    onEmpty: () => Option.none<number>(),
    onNonEmpty: (some) => Option.some(Arr.min(some, Order.Number)),
  });

const foundInOf = (reachCase: ReachCase, context: Context): readonly string[] =>
  pipe(
    context.texts,
    Arr.filter((skill) => markersMatch(skill.text, reachCase.markers)),
    Arr.map((skill) => skill.base),
    Arr.dedupe,
    Arr.sortBy(Order.String),
  );

const ranksWhere = <Item>(
  items: readonly Item[],
  ranks: readonly number[],
  keep: (item: Item) => boolean,
): Option.Option<number> =>
  smallest(
    pipe(
      Arr.zip(items, ranks),
      Arr.filter(([item]) => keep(item)),
      Arr.map(([, rank]) => rank),
    ),
  );

const routedRankOf = (
  reachCase: ReachCase,
  context: Context,
  foundIn: readonly string[],
): Option.Option<number> => {
  const known = new Set(
    pipe(
      context.entries,
      Arr.map((entry) => entry.base),
    ),
  );
  const bullets = hubBullets(context.hubInline, known);
  const texts = pipe(
    bullets,
    Arr.map((bullet) => bullet.text),
  );
  return ranksWhere(bullets, rankOf(reachCase.instruction, texts), (bullet) =>
    pipe(
      bullet.names,
      Arr.some((name) => Arr.contains(foundIn, name)),
    ),
  );
};

const describedText = (context: Context, name: string): string =>
  pipe(
    Arr.findFirst(context.entries, (entry) => entry.base === name && entry.invocable),
    Option.map((entry) => `${name} ${entry.description}`),
    Option.getOrElse(() => `${name} `),
  );

const descriptionRankOf = (
  reachCase: ReachCase,
  context: Context,
  foundIn: readonly string[],
): Option.Option<number> => {
  const names = pipe(
    context.entries,
    Arr.map((entry) => entry.base),
    Arr.dedupe,
  );
  const documents = pipe(
    names,
    Arr.map((name) => describedText(context, name)),
  );
  return ranksWhere(names, rankOf(reachCase.instruction, documents), (name) =>
    Arr.contains(foundIn, name),
  );
};

const chunkRankOf = (reachCase: ReachCase, context: Context): Option.Option<number> => {
  const scores = scoresOf(context.chunkIndex, reachCase.instruction);
  const gold = pipe(
    Arr.zip(context.chunks, scores),
    Arr.filter(([chunk]) => markersMatch(chunk.text, reachCase.markers)),
    Arr.map(([, score]) => score),
  );
  return pipe(
    Arr.match(gold, {
      onEmpty: () => Option.none<number>(),
      onNonEmpty: (some) => Option.some(Arr.max(some, Order.Number)),
    }),
    Option.map((best) =>
      pipe(
        scores,
        Arr.filter((score) => score > best),
        Arr.length,
        Num.increment,
      ),
    ),
  );
};

export const within = (rank: Option.Option<number>, top: number): boolean =>
  Option.exists(rank, (value) => value <= top);

/** @hime5 cogload.skill-reach.evaluate.ranks */
interface Ranks {
  readonly foundIn: readonly string[];
  readonly inline: boolean;
  readonly routedRank: Option.Option<number>;
  readonly describedAmongFound: boolean;
  readonly descriptionRank: Option.Option<number>;
}

const ranksOf = (reachCase: ReachCase, context: Context): Ranks => {
  const foundIn = foundInOf(reachCase, context);
  return {
    foundIn,
    inline: markersMatch(context.hubInline, reachCase.markers),
    routedRank: routedRankOf(reachCase, context, foundIn),
    describedAmongFound: pipe(
      context.entries,
      Arr.some((entry) => Arr.contains(foundIn, entry.base) && context.described.has(entry.listed)),
    ),
    descriptionRank: descriptionRankOf(reachCase, context, foundIn),
  };
};

const channelsOf = (ranks: Ranks, top: number): readonly Channel[] => {
  const open: readonly (readonly [Channel, boolean])[] = [
    ["inline", ranks.inline],
    ["hub", within(ranks.routedRank, top)],
    ["listing", ranks.describedAmongFound && within(ranks.descriptionRank, top)],
  ];
  return pipe(
    open,
    Arr.filter(([, isOpen]) => Arr.isReadonlyArrayNonEmpty(ranks.foundIn) && isOpen),
    Arr.map(([channel]) => channel),
  );
};

export const evaluate = (reachCase: ReachCase, context: Context, top: number = TOP): Verdict => {
  const ranks = ranksOf(reachCase, context);
  const reachedBy = channelsOf(ranks, top);
  return {
    id: reachCase.id,
    ...ranks,
    written: Arr.isReadonlyArrayNonEmpty(ranks.foundIn),
    chunkRank: chunkRankOf(reachCase, context),
    reachedBy,
    reached: Arr.isReadonlyArrayNonEmpty(reachedBy),
  };
};
