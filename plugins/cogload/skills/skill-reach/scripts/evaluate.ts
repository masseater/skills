import { Array as Arr, Number as Num, Option, Order, String as Str, pipe } from "effect";

import { groupIn, headingOf } from "./frontmatter.ts";
import { markersMatch } from "./reach.ts";
import type { Channel, Context, ReachCase, Verdict } from "./reach.ts";
import { rankOf, scoresOf } from "./retrieval.ts";

/** @hime5 cogload.skill-reach.evaluate.top */
export const TOP = 3;
/** @hime5 cogload.skill-reach.evaluate.bullet-pattern */
const BULLET = /^\s*[-*]\s/u;
/** @hime5 cogload.skill-reach.evaluate.code-name */
const CODE_NAME = /`(?<name>[a-z0-9][a-z0-9-]*)`/gu;

/** @hime5 cogload.skill-reach.evaluate.bullet */
interface Bullet {
  readonly text: string;
  readonly names: readonly string[];
}

const codeNamesIn = (line: string, known: ReadonlySet<string>): readonly string[] =>
  pipe(
    Arr.fromIterable(Str.matchAll(CODE_NAME)(line)),
    Arr.map((match) =>
      pipe(
        Option.fromUndefinedOr(match.groups),
        Option.map((groups) => groupIn(groups, "name")),
      ),
    ),
    Arr.getSomes,
    Arr.filter((name) => known.has(name)),
  );

const hubBullets = (hubText: string, known: ReadonlySet<string>): readonly Bullet[] => {
  const [, found] = pipe(
    Str.split("\n")(hubText),
    Arr.mapAccum("", (heading, line) => {
      const title = headingOf(line);
      if (Option.isSome(title)) {
        return [title.value, Option.none<Bullet>()];
      }
      const names = codeNamesIn(line, known);
      const bullet = Option.liftPredicate(
        { text: `${heading} ${line}`, names },
        () => BULLET.test(line) && Arr.isReadonlyArrayNonEmpty(names),
      );
      return [heading, bullet];
    }),
  );
  return Arr.getSomes(found);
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
