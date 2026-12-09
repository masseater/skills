import { Array as Arr, Option, String as Str, pipe } from "./vendor/effect.js";

/** @hime5 cogload.hooks.select-lines.role */
export type Role = "start" | "done" | "ask" | "detail";

/** @hime5 cogload.hooks.select-lines.unit */
export interface Unit {
  readonly text: string;
  readonly isJudged: boolean;
}

/** @hime5 cogload.hooks.select-lines.scan */
interface Scan {
  readonly block: Option.Option<readonly string[]>;
  readonly isFenced: boolean;
}

/** @hime5 cogload.hooks.select-lines.fence */
const FENCE = /^\s*(?:```|~~~)/u;
/** @hime5 cogload.hooks.select-lines.table */
const TABLE = /^\s*\|/u;
/** @hime5 cogload.hooks.select-lines.heading */
const HEADING = /^\s*#{1,6}\s/u;
/** @hime5 cogload.hooks.select-lines.line-break */
const LINE_BREAK = "\n";
/** @hime5 cogload.hooks.select-lines.paragraph-break */
const PARAGRAPH_BREAK = "\n\n";
const OPEN: Scan = { block: Option.none(), isFenced: false };

const closed = (block: Option.Option<readonly string[]>): readonly Unit[] =>
  pipe(
    block,
    Option.map((lines) => ({ text: Arr.join(lines, LINE_BREAK), isJudged: false })),
    Option.toArray,
  );

const plainUnit = (line: string): readonly Unit[] =>
  pipe(
    Option.liftPredicate(line, (text) => Str.isNonEmpty(Str.trim(text))),
    Option.map((text) => ({ text, isJudged: !HEADING.test(text) })),
    Option.toArray,
  );

const fencedStep = (scan: Scan, line: string): readonly [Scan, readonly Unit[]] => {
  const block = pipe(
    scan.block,
    Option.map((lines) => Arr.append(lines, line)),
  );
  if (FENCE.test(line)) {
    return [OPEN, closed(block)];
  }
  return [{ block, isFenced: true }, []];
};

const step = (scan: Scan, line: string): readonly [Scan, readonly Unit[]] => {
  if (scan.isFenced) {
    return fencedStep(scan, line);
  }
  if (FENCE.test(line)) {
    return [{ block: Option.some([line]), isFenced: true }, closed(scan.block)];
  }
  if (TABLE.test(line)) {
    const lines = Option.getOrElse(scan.block, (): readonly string[] => []);
    return [{ block: Option.some(Arr.append(lines, line)), isFenced: false }, []];
  }
  return [OPEN, [...closed(scan.block), ...plainUnit(line)]];
};

export const splitUnits = (message: string): readonly Unit[] => {
  const [last, units] = Arr.mapAccum(Str.split(message, LINE_BREAK), OPEN, step);
  return [...Arr.flatten(units), ...closed(last.block)];
};

/** @hime5 cogload.hooks.select-lines.composed */
export interface Composed {
  readonly shown: string;
  readonly ask: readonly string[];
  readonly dropped: number;
}

const roleAt =
  (roles: readonly Role[]) =>
  (unit: Unit, index: number): readonly [Role, string] => [
    Option.getOrElse(Arr.get(roles, index), (): Role => "detail"),
    unit.text,
  ];

const textsWith = (
  roled: readonly (readonly [Role, string])[],
  wanted: readonly Role[],
): readonly string[] =>
  pipe(
    roled,
    Arr.filter(([role]) => Arr.contains(wanted, role)),
    Arr.map(([, text]) => text),
  );

export const compose = (units: readonly Unit[], roles: readonly Role[]): Composed => {
  const roled = pipe(units, Arr.map(roleAt(roles)));
  const ask = textsWith(roled, ["ask"]);
  const body = textsWith(roled, ["start", "done"]);
  const shown = pipe(
    [Arr.join(body, LINE_BREAK), Arr.join(ask, LINE_BREAK)],
    Arr.filter((part) => Str.isNonEmpty(part)),
    Arr.join(PARAGRAPH_BREAK),
  );
  return { shown, ask, dropped: textsWith(roled, ["detail"]).length };
};
