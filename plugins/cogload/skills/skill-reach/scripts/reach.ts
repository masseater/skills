import {
  Array as Arr,
  Number as Num,
  Option,
  Order,
  Record as Rec,
  String as Str,
  pipe,
} from "effect";

import { frontmatterOf, headingOf } from "./frontmatter.ts";
import type { Index } from "./retrieval.ts";

/** @hime5 cogload.skill-reach.reach.entry-overhead */
const ENTRY_OVERHEAD = 4;
/** @hime5 cogload.skill-reach.reach.unknown-description-chars */
const UNKNOWN_DESCRIPTION_CHARS = 550;
/** @hime5 cogload.skill-reach.reach.one */
const ONE = 1;
/** @hime5 cogload.skill-reach.reach.none */
const NONE = 0;
/** @hime5 cogload.skill-reach.reach.min-chunk */
const MIN_CHUNK = 12;
/** @hime5 cogload.skill-reach.reach.default-budget */
const DEFAULT_BUDGET = 30_000;
/** @hime5 cogload.skill-reach.reach.over-budget-prefix */
const OVER_BUDGET_PREFIX = "Skill listing over budget: ";
/** @hime5 cogload.skill-reach.reach.over-budget-skills */
const OVER_BUDGET_SKILLS = " skills, ";
/** @hime5 cogload.skill-reach.reach.over-budget-chars */
const OVER_BUDGET_CHARS = " chars > ";
/** @hime5 cogload.skill-reach.reach.over-budget-suffix */
const OVER_BUDGET_SUFFIX = " budget";

/** @hime5 cogload.skill-reach.reach.reach-case */
export interface ReachCase {
  readonly id: string;
  readonly date: string;
  readonly instruction: string;
  readonly rule: string;
  readonly markers: readonly string[];
  readonly source: string;
}

/** @hime5 cogload.skill-reach.reach.probe */
export interface Probe {
  readonly claudeVersion: string;
  readonly cwd: string;
  readonly addDirs: readonly string[];
  readonly names: readonly string[];
  readonly listingCount: number;
  readonly listingChars: number;
  readonly budget: number;
  readonly takenAt: string;
}

/** @hime5 cogload.skill-reach.reach.entry */
export interface Entry {
  readonly listed: string;
  readonly base: string;
  readonly directory: Option.Option<string>;
  readonly description: string;
  readonly invocable: boolean;
}

/** @hime5 cogload.skill-reach.reach.channel */
export type Channel = "inline" | "hub" | "listing";

/** @hime5 cogload.skill-reach.reach.verdict */
export interface Verdict {
  readonly id: string;
  readonly foundIn: readonly string[];
  readonly written: boolean;
  readonly inline: boolean;
  readonly routedRank: Option.Option<number>;
  readonly describedAmongFound: boolean;
  readonly descriptionRank: Option.Option<number>;
  readonly chunkRank: Option.Option<number>;
  readonly reachedBy: readonly Channel[];
  readonly reached: boolean;
}

/** @hime5 cogload.skill-reach.reach.chunk */
export interface Chunk {
  readonly skill: string;
  readonly text: string;
}

/** @hime5 cogload.skill-reach.reach.skill-text */
export interface SkillText {
  readonly base: string;
  readonly text: string;
}

/** @hime5 cogload.skill-reach.reach.context */
export interface Context {
  readonly entries: readonly Entry[];
  readonly described: ReadonlySet<string>;
  readonly hubInline: string;
  readonly texts: readonly SkillText[];
  readonly chunks: readonly Chunk[];
  readonly chunkIndex: Index;
}

const costOf = (entry: Entry): number =>
  Option.match(entry.directory, {
    onNone: () => UNKNOWN_DESCRIPTION_CHARS,
    onSome: () => entry.description.length,
  });

export const describedUnder = (entries: readonly Entry[], budget: number): ReadonlySet<string> => {
  const invocable = pipe(
    entries,
    Arr.filter((entry) => entry.invocable),
  );
  const names = Num.sumAll(
    pipe(
      invocable,
      Arr.map((entry) => entry.listed.length + ENTRY_OVERHEAD),
    ),
  );
  const [, used] = pipe(
    invocable,
    Arr.mapAccum(names, (total, entry) => {
      const after = total + costOf(entry);
      return [after, { entry, total: after }];
    }),
  );
  return new Set(
    pipe(
      used,
      Arr.takeWhile(({ total }) => total <= budget),
      Arr.map(({ entry }) => entry.listed),
    ),
  );
};

export const markersMatch = (text: string, markers: readonly string[]): boolean => {
  const patterns = pipe(
    markers,
    Arr.map((marker) => new RegExp(marker, "iu")),
  );
  return pipe(
    Str.split("\n")(text),
    Arr.some((line) =>
      pipe(
        patterns,
        Arr.every((pattern) => pattern.test(line)),
      ),
    ),
  );
};

const distinctTexts = (group: readonly SkillText[]): number =>
  new Set(
    pipe(
      group,
      Arr.map((one) => one.text),
    ),
  ).size;

export const divergedNames = (texts: readonly SkillText[]): readonly string[] =>
  pipe(
    Arr.groupBy(texts, (text) => text.base),
    Rec.filter((group) => distinctTexts(group) > ONE),
    Rec.keys,
    Arr.sortBy(Order.String),
  );

/** @hime5 cogload.skill-reach.reach.chunk-line */
export interface ChunkLine {
  readonly chunk: Chunk;
  readonly line: string;
}

export const chunkLinesOf = (base: string, markdown: string): readonly ChunkLine[] => {
  const { body } = frontmatterOf(markdown);
  const [, found] = pipe(
    Str.split("\n")(body),
    Arr.mapAccum("", (heading, raw) => {
      const title = headingOf(raw);
      if (Option.isSome(title)) {
        return [title.value, Option.none<ChunkLine>()];
      }
      const line = Str.trim(raw);
      const chunk = Option.liftPredicate(
        { chunk: { skill: base, text: `${base} ${heading} ${line}` }, line },
        () => line.length >= MIN_CHUNK,
      );
      return [heading, chunk];
    }),
  );
  return Arr.getSomes(found);
};

export const uniqueChunks = (lines: readonly ChunkLine[]): readonly Chunk[] =>
  pipe(
    lines,
    Arr.dedupeWith(
      (left, right) => left.chunk.skill === right.chunk.skill && left.line === right.line,
    ),
    Arr.map((line) => line.chunk),
  );

const parseNonNegativeInt = (text: string): Option.Option<number> => {
  if (
    Str.isEmpty(text) ||
    !Arr.every(Arr.fromIterable(text), (char) => char >= "0" && char <= "9")
  ) {
    return Option.none();
  }
  return Option.some(Number(text));
};

export const budgetOf = (log: string): Pick<Probe, "listingCount" | "listingChars" | "budget"> => {
  const fallback = { listingCount: NONE, listingChars: NONE, budget: DEFAULT_BUDGET };
  const start = Str.indexOf(OVER_BUDGET_PREFIX)(log);
  if (Option.isNone(start)) {
    return fallback;
  }
  const rest = Str.slice(start.value + OVER_BUDGET_PREFIX.length)(log);
  const skillsAt = Str.indexOf(OVER_BUDGET_SKILLS)(rest);
  if (Option.isNone(skillsAt)) {
    return fallback;
  }
  const afterSkills = Str.slice(skillsAt.value + OVER_BUDGET_SKILLS.length)(rest);
  const charsAt = Str.indexOf(OVER_BUDGET_CHARS)(afterSkills);
  if (Option.isNone(charsAt)) {
    return fallback;
  }
  const afterChars = Str.slice(charsAt.value + OVER_BUDGET_CHARS.length)(afterSkills);
  const budgetAt = Str.indexOf(OVER_BUDGET_SUFFIX)(afterChars);
  if (Option.isNone(budgetAt)) {
    return fallback;
  }
  const count = parseNonNegativeInt(Str.slice(NONE, skillsAt.value)(rest));
  const chars = parseNonNegativeInt(Str.slice(NONE, charsAt.value)(afterSkills));
  const budget = parseNonNegativeInt(Str.slice(NONE, budgetAt.value)(afterChars));
  if (Option.isSome(count) && Option.isSome(chars) && Option.isSome(budget)) {
    return { listingCount: count.value, listingChars: chars.value, budget: budget.value };
  }
  return fallback;
};
