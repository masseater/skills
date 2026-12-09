import { Array as Arr, Option, pipe } from "effect";

import { TOP, within } from "./evaluate.ts";
import { divergedNames } from "./reach.ts";
import type { Channel, Context, Probe, ReachCase, Verdict } from "./reach.ts";

/** @hime5 cogload.skill-reach.report.wide */
const WIDE = 10;
/** @hime5 cogload.skill-reach.report.none */
const NONE = 0;
/** @hime5 cogload.skill-reach.report.percent */
const PERCENT = 100;
/** @hime5 cogload.skill-reach.report.percent-digits */
const PERCENT_DIGITS = 1;
/** @hime5 cogload.skill-reach.report.shown-diverged */
const SHOWN_DIVERGED = 12;

/** @hime5 cogload.skill-reach.report.report */
export interface Report {
  readonly cases: readonly ReachCase[];
  readonly verdicts: readonly Verdict[];
  readonly probe: Probe;
  readonly context: Context;
}

const percent = (count: number, total: number): string => {
  if (total === NONE) {
    return "-";
  }
  return `${((PERCENT * count) / total).toFixed(PERCENT_DIGITS)}%`;
};

const mark = (value: boolean, yes: string, no: string): string => {
  if (value) {
    return yes;
  }
  return no;
};

const shownRank = (rank: Option.Option<number>): string =>
  Option.match(rank, { onNone: () => "", onSome: String });

const divergedLine = (diverged: readonly string[]): string => {
  if (Arr.isReadonlyArrayEmpty(diverged)) {
    return "0";
  }
  const more = mark(diverged.length > SHOWN_DIVERGED, ", …", "");
  const shown = pipe(Arr.take(diverged, SHOWN_DIVERGED), Arr.join(", "));
  return `${diverged.length} (${shown}${more})`;
};

const caseRow = (verdict: Verdict): string => {
  const cells = [
    verdict.id,
    mark(verdict.written, "y", "**no**"),
    mark(verdict.inline, "y", ""),
    shownRank(verdict.routedRank),
    mark(verdict.describedAmongFound, "y", ""),
    shownRank(verdict.descriptionRank),
    shownRank(verdict.chunkRank),
    mark(verdict.reached, "y", "**no**"),
    Arr.join(verdict.foundIn, ", "),
  ];
  return `| ${Arr.join(cells, " | ")} |`;
};

const casesWhere = (input: Report, predicate: (verdict: Verdict) => boolean): readonly string[] =>
  pipe(
    Arr.zip(input.cases, input.verdicts),
    Arr.filter(([, verdict]) => predicate(verdict)),
    Arr.map(([reachCase]) => `- ${reachCase.id}: ${reachCase.rule}`),
  );

const countWhere = <Item>(items: readonly Item[], predicate: (item: Item) => boolean): number =>
  pipe(items, Arr.filter(predicate), Arr.length);

const listingLines = ({ probe, context }: Report): readonly string[] => {
  const described = countWhere(context.entries, (entry) => context.described.has(entry.listed));
  const invocable = countWhere(context.entries, (entry) => entry.invocable);
  const fits = percent(Math.min(probe.budget, probe.listingChars), probe.listingChars);
  const diverged = divergedLine(divergedNames(context.texts));
  return [
    `# skill-reach ${probe.takenAt}`,
    "",
    `- Claude Code ${probe.claudeVersion}, cwd ${probe.cwd}, add-dir ${probe.addDirs.length}`,
    `- listing: ${probe.listingCount} skills, ${probe.listingChars} chars, budget ${probe.budget} (${fits} fits)`,
    `- descriptions shown (modeled): ${described} of ${invocable} (${percent(described, invocable)})`,
    `- names listed from several copies whose text differs: ${diverged}`,
  ];
};

const reachLines = ({ verdicts }: Report): readonly string[] => {
  const total = verdicts.length;
  const count = (predicate: (verdict: Verdict) => boolean): number =>
    countWhere(verdicts, predicate);
  const written = count((verdict) => verdict.written);
  const reached = count((verdict) => verdict.reached);
  const via = (channel: Channel): number =>
    count((verdict) => Arr.contains(verdict.reachedBy, channel));
  const describedWithin = (top: number): number =>
    count((verdict) => verdict.written && within(verdict.descriptionRank, top));
  const ruleWithin = (top: number): number => count((verdict) => within(verdict.chunkRank, top));
  return [
    `## reach (top ${TOP})`,
    "",
    `- cases: ${total}`,
    `- rule written in some skill: ${written} (${percent(written, total)})`,
    `- **reached: ${reached} (${percent(reached, total)})**`,
    `- by channel: inline ${via("inline")}, hub ${via("hub")}, listing ${via("listing")}`,
    `- description rank ≤${TOP}: ${describedWithin(TOP)}, ≤${WIDE}: ${describedWithin(WIDE)}`,
    "",
    `- rule-level retrieval (every rule line of every skill is a candidate): rank ≤${TOP}: ${ruleWithin(TOP)}, ≤${WIDE}: ${ruleWithin(WIDE)}`,
  ];
};

export const report = (input: Report): string => {
  const lines = [
    ...listingLines(input),
    "",
    ...reachLines(input),
    "",
    "## per case",
    "",
    "| id | written | inline | hub rank | described | desc rank | rule rank | reached | found in |",
    "| --- | --- | --- | --- | --- | --- | --- | --- | --- |",
    ...pipe(input.verdicts, Arr.map(caseRow)),
    "",
    "## not written in any skill",
    "",
    ...casesWhere(input, (verdict) => !verdict.written),
    "",
    "## written but not reached",
    "",
    ...casesWhere(input, (verdict) => verdict.written && !verdict.reached),
  ];
  return `${Arr.join(lines, "\n")}\n`;
};
