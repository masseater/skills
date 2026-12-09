import { Array as Arr, Console, Effect, Runtime, Schema, String as Str, pipe } from "effect";
import type { ElementHandle, Page } from "playwright";

import { markOf, sizeOf, traced } from "./geometry.ts";
import type { Mark, Shape, Tracing } from "./geometry.ts";

/** @hime5 art-workflow.sheet-browser.found */
const FOUND = 1;
/** @hime5 art-workflow.sheet-browser.marked */
const MARKED = '[data-wobble="ignore"]';
/** @hime5 art-workflow.sheet-browser.reasoned */
const REASONED = `${MARKED}[data-wobble-reason]`;
/** @hime5 art-workflow.sheet-browser.unreasoned */
const UNREASONED = `${MARKED}:not([data-wobble-reason])`;
/** @hime5 art-workflow.sheet-browser.shapes */
const SHAPES = "path,polygon,polyline";

const taggedError = Schema.TaggedError;

export class LintFailed extends taggedError<LintFailed, { readonly brand: unique symbol }>()(
  "LintFailed",
  { exit: Schema.Finite, message: Schema.String },
) {
  public override readonly [Runtime.errorExitCode] = this.exit;
  public override readonly [Runtime.errorReported] = false;
}

export const announced = <Value, Needs>(
  effect: Effect.Effect<Value, LintFailed, Needs>,
): Effect.Effect<Value, LintFailed, Needs> =>
  effect.pipe(Effect.tapError((failure) => Console.error(failure.message)));

export const inBrowser = <Value>(work: () => Promise<Value>): Effect.Effect<Value, LintFailed> =>
  announced(
    Effect.tryPromise({
      try: work,
      catch: (cause) => LintFailed.make({ exit: FOUND, message: String(cause) }),
    }),
  );

/** @hime5 art-workflow.sheet-browser.exemption */
export interface Exemption {
  readonly selector: string;
  readonly reason: string;
}

/** @hime5 art-workflow.sheet-browser.sampling */
export interface Sampling {
  readonly step: number;
  readonly minLength: number;
  readonly ignore: readonly Exemption[];
}

/** @hime5 art-workflow.sheet-browser.ignored */
export interface Ignored {
  readonly what: string;
  readonly reason: string;
}

/** @hime5 art-workflow.sheet-browser.sampled */
export interface Sampled {
  readonly ignored: readonly Ignored[];
  readonly errors: readonly string[];
  readonly shapes: readonly Shape[];
  readonly width: number;
  readonly height: number;
}

const labelOf = (mark: Mark): string => {
  if (Str.isEmpty(mark.id)) {
    return `<${mark.tag}>`;
  }
  return `#${mark.id}`;
};

const marksAt = Effect.fn("marksAt")(function* marksAt(page: Page, selector: string) {
  const handles = yield* inBrowser(() => page.$$(selector));
  return yield* Effect.forEach(handles, (handle) => inBrowser(() => handle.evaluate(markOf)), {
    concurrency: 1,
  });
});

const exemptionOf = Effect.fn("exemptionOf")(function* exemptionOf(
  page: Page,
  exemption: Exemption,
) {
  const count = yield* inBrowser(() => page.locator(exemption.selector).count());
  return { what: `${exemption.selector} (${count})`, reason: exemption.reason } satisfies Ignored;
});

const tracedAt = (handle: ElementHandle, tracing: Tracing): Effect.Effect<Shape, LintFailed> =>
  inBrowser(() => handle.evaluate(traced, tracing));

const shapesIn = Effect.fn("shapesIn")(function* shapesIn(page: Page, sampling: Sampling) {
  const skipped = pipe(
    sampling.ignore,
    Arr.map((exemption) => exemption.selector),
    Arr.prepend(REASONED),
    Arr.join(","),
  );
  const tracing = { skipped, step: sampling.step, minLength: sampling.minLength };
  const handles = yield* inBrowser(() => page.$$(SHAPES));
  const shapes = yield* Effect.forEach(handles, (handle) => tracedAt(handle, tracing), {
    concurrency: 1,
  });
  return pipe(
    shapes,
    Arr.filter((shape) => Arr.isReadonlyArrayNonEmpty(shape.points)),
  );
});

const ignoredIn = Effect.fn("ignoredIn")(function* ignoredIn(page: Page, sampling: Sampling) {
  const reasoned = yield* marksAt(page, REASONED);
  const configured = yield* Effect.forEach(
    sampling.ignore,
    (exemption) => exemptionOf(page, exemption),
    { concurrency: 1 },
  );
  return [
    ...pipe(
      reasoned,
      Arr.map((mark): Ignored => ({ what: labelOf(mark), reason: mark.reason })),
    ),
    ...configured,
  ];
});

const errorOf = (mark: Mark): string =>
  `<${mark.tag} id="${mark.id}"> has data-wobble="ignore" without data-wobble-reason`;

export const sampleSvg = Effect.fn("sampleSvg")(function* sampleSvg(
  page: Page,
  svg: string,
  sampling: Sampling,
) {
  yield* inBrowser(() => page.setContent(`<html><body style="margin:0">${svg}</body></html>`));
  const ignored = yield* ignoredIn(page, sampling);
  const unreasoned = yield* marksAt(page, UNREASONED);
  const shapes = yield* shapesIn(page, sampling);
  const size = yield* inBrowser(() => page.locator("svg").first().evaluate(sizeOf));
  const errors = pipe(unreasoned, Arr.map(errorOf));
  return { ignored, errors, shapes, ...size } satisfies Sampled;
});
