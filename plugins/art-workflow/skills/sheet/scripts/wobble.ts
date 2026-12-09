import { Array as Arr, Number as Num, Order, pipe } from "effect";

/** @hime5 art-workflow.sheet-wobble.none */
const NONE = 0;
/** @hime5 art-workflow.sheet-wobble.next */
const NEXT = 1;
/** @hime5 art-workflow.sheet-wobble.halves */
const HALVES = 2;
/** @hime5 art-workflow.sheet-wobble.min-half */
const MIN_HALF = 2;
/** @hime5 art-workflow.sheet-wobble.reversal-share */
const REVERSAL_SHARE = 0.75;
/** @hime5 art-workflow.sheet-wobble.full-turn */
const FULL_TURN = HALVES * Math.PI;
/** @hime5 art-workflow.sheet-wobble.reversal */
const REVERSAL = REVERSAL_SHARE * Math.PI;

/** @hime5 art-workflow.sheet-wobble.point */
export interface Point {
  readonly x: number;
  readonly y: number;
}

/** @hime5 art-workflow.sheet-wobble.settings */
export interface Settings {
  readonly window: number;
  readonly alternations: number;
  readonly minTurn: number;
  readonly maxTurn: number;
  readonly maxAmplitude: number;
  readonly step: number;
}

/** @hime5 art-workflow.sheet-wobble.wobble */
export interface Wobble {
  readonly flagged: readonly (readonly Point[])[];
  readonly length: number;
}

/** @hime5 art-workflow.sheet-wobble.turn */
interface Turn {
  readonly index: number;
  readonly angle: number;
}

/** @hime5 art-workflow.sheet-wobble.run */
interface Run {
  readonly start: number;
  readonly end: number;
  readonly sum: number;
}

/** @hime5 art-workflow.sheet-wobble.span */
interface Span {
  readonly start: number;
  readonly end: number;
}

const wrapped = (angle: number): number => {
  if (angle > Math.PI) {
    return angle - FULL_TURN;
  }
  if (angle < -Math.PI) {
    return angle + FULL_TURN;
  }
  return angle;
};

const headingsOf = (points: readonly Point[]): readonly number[] =>
  pipe(
    points,
    Arr.drop(NEXT),
    Arr.zip(points),
    Arr.map(([next, previous]) => Math.atan2(next.y - previous.y, next.x - previous.x)),
  );

const turnsOf = (points: readonly Point[]): readonly Turn[] => {
  const headings = headingsOf(points);
  return pipe(
    headings,
    Arr.drop(NEXT),
    Arr.zip(headings),
    Arr.map(([next, previous], index): Turn => ({ index, angle: wrapped(next - previous) })),
  );
};

const isBend = (turn: Turn): boolean =>
  Math.abs(turn.angle) <= REVERSAL && Math.sign(turn.angle) !== NONE;

const runOf = (turns: Arr.NonEmptyReadonlyArray<Turn>): Run => ({
  start: Arr.headNonEmpty(turns).index,
  end: Arr.lastNonEmpty(turns).index,
  sum: pipe(
    turns,
    Arr.map((turn) => turn.angle),
    Num.sumAll,
  ),
});

const sameSign = (left: Turn, right: Turn): boolean =>
  Math.sign(left.angle) === Math.sign(right.angle);

const runsOf = (turns: readonly Turn[]): readonly Run[] =>
  pipe(
    turns,
    Arr.filter(isBend),
    Arr.match({
      onEmpty: (): readonly Run[] => [],
      onNonEmpty: (bends) => pipe(bends, Arr.groupWith(sameSign), Arr.map(runOf)),
    }),
  );

const alternationsOf = (runs: readonly Run[], settings: Settings): readonly Span[] => {
  const kept = pipe(
    runs,
    Arr.filter((run) => Math.abs(run.sum) >= settings.minTurn),
  );
  return pipe(
    kept,
    Arr.drop(NEXT),
    Arr.zip(kept),
    Arr.filter(
      ([current, previous]) =>
        Math.abs(current.sum) <= settings.maxTurn &&
        Math.abs(previous.sum) <= settings.maxTurn &&
        Math.sign(current.sum) !== Math.sign(previous.sum),
    ),
    Arr.map(([current, previous]) => ({ start: previous.start, end: current.end })),
  );
};

const within = (points: readonly Point[], span: Span): readonly Point[] =>
  pipe(points, Arr.drop(span.start), Arr.take(span.end - span.start + NEXT));

const meanOf = (values: readonly number[]): number => Num.sumAll(values) / values.length;

const offsetFrom = (point: Point, around: readonly Point[]): number => {
  const x = meanOf(
    pipe(
      around,
      Arr.map((near) => near.x),
    ),
  );
  const y = meanOf(
    pipe(
      around,
      Arr.map((near) => near.y),
    ),
  );
  return Math.hypot(point.x - x, point.y - y);
};

const widest = Arr.match({
  onEmpty: () => NONE,
  onNonEmpty: Arr.max(Order.Number),
});

const amplitude = (points: readonly Point[], settings: Settings, span: Span): number => {
  const half = Math.max(MIN_HALF, Math.round(settings.window / settings.step / HALVES));
  const aroundOf = (index: number): Span => ({
    start: Math.max(NONE, index - half),
    end: index + half,
  });
  return widest(
    pipe(
      within(points, span),
      Arr.map((point, offset) => offsetFrom(point, within(points, aroundOf(span.start + offset)))),
    ),
  );
};

const reachOf = (span: Span): Span => ({ start: span.start, end: span.end + NEXT });

const reachedIn =
  (points: readonly Point[]) =>
  (span: Span): readonly Point[] =>
    within(points, reachOf(span));

const isWobbly =
  (points: readonly Point[], settings: Settings) =>
  (span: Span): boolean =>
    span.end - span.start <= settings.window / settings.step &&
    amplitude(points, settings, reachOf(span)) <= settings.maxAmplitude;

export const analyze = (points: readonly Point[], settings: Settings): Wobble => {
  const alternations = alternationsOf(runsOf(turnsOf(points)), settings);
  const lasts = pipe(alternations, Arr.drop(settings.alternations - NEXT));
  const windows = pipe(
    alternations,
    Arr.zip(lasts),
    Arr.map(([first, last]): Span => ({ start: first.start, end: last.end })),
    Arr.filter(isWobbly(points, settings)),
  );
  return {
    flagged: pipe(windows, Arr.map(reachedIn(points))),
    length: pipe(
      windows,
      Arr.map((span) => (span.end - span.start) * settings.step),
      Num.sumAll,
    ),
  };
};
