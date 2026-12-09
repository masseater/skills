import { runMain } from "@r_masseater/masseater-utils/node-main";
import {
  Array as Arr,
  Console,
  Effect,
  FileSystem,
  Number as Num,
  Option,
  Schema,
  pipe,
} from "effect";
import { Argument, Command, Flag } from "effect/cli";
import { chromium } from "playwright";
import type { Page } from "playwright";

import { LintFailed, announced, inBrowser, sampleSvg } from "./browser.ts";
import type { Sampled, Sampling } from "./browser.ts";
import { analyze } from "./wobble.ts";
import type { Point, Settings, Wobble } from "./wobble.ts";

/** @hime5 art-workflow.sheet-lint-wobble.version */
const VERSION = "0.0.0";
/** @hime5 art-workflow.sheet-lint-wobble.default-config */
const DEFAULT_CONFIG = "wobble.config.json";
/** @hime5 art-workflow.sheet-lint-wobble.step */
const STEP = 1.5;
/** @hime5 art-workflow.sheet-lint-wobble.window */
const WINDOW = 40;
/** @hime5 art-workflow.sheet-lint-wobble.alternations */
const ALTERNATIONS = 3;
/** @hime5 art-workflow.sheet-lint-wobble.min-turn */
const MIN_TURN = 0.06;
/** @hime5 art-workflow.sheet-lint-wobble.max-turn */
const MAX_TURN = 0.6;
/** @hime5 art-workflow.sheet-lint-wobble.max-amplitude */
const MAX_AMPLITUDE = 6;
/** @hime5 art-workflow.sheet-lint-wobble.min-length */
const MIN_LENGTH = 30;
/** @hime5 art-workflow.sheet-lint-wobble.percent */
const PERCENT = 100;
/** @hime5 art-workflow.sheet-lint-wobble.digits */
const DIGITS = 2;
/** @hime5 art-workflow.sheet-lint-wobble.found */
const FOUND = 1;
/** @hime5 art-workflow.sheet-lint-wobble.refused */
const REFUSED = 2;

/** @hime5 art-workflow.sheet-lint-wobble.defaulted-number */
type DefaultedNumber = Schema.withDecodingDefaultKey<Schema.Finite>;

const defaulted = (value: number): DefaultedNumber =>
  Schema.Finite.pipe(Schema.withDecodingDefaultKey(Effect.succeed(value)));

/** @hime5 art-workflow.sheet-lint-wobble.exemption */
const Exemption = Schema.Struct({ selector: Schema.String, reason: Schema.NonEmptyString });

/** @hime5 art-workflow.sheet-lint-wobble.exemptions */
const Exemptions = Schema.Array(Exemption).pipe(Schema.withDecodingDefaultKey(Effect.succeed([])));

/** @hime5 art-workflow.sheet-lint-wobble.config */
const Config = Schema.Struct({
  window: defaulted(WINDOW),
  alternations: defaulted(ALTERNATIONS),
  minTurn: defaulted(MIN_TURN),
  maxTurn: defaulted(MAX_TURN),
  maxAmplitude: defaulted(MAX_AMPLITUDE),
  minLength: defaulted(MIN_LENGTH),
  ignore: Exemptions,
});

type ConfigValues = typeof Config.Type;

const decodeConfig = Schema.decodeUnknownEffect(Schema.fromJsonString(Config));

const encodeJson = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));

const failWith = (exit: number, message: string): Effect.Effect<never, LintFailed> =>
  Console.error(message).pipe(Effect.andThen(LintFailed.make({ exit, message })));

const configAt = Effect.fn("configAt")(function* configAt(file: string) {
  const fs = yield* FileSystem.FileSystem;
  const text = yield* fs.readFileString(file);
  return yield* announced(
    decodeConfig(text).pipe(
      Effect.mapError((issue) =>
        LintFailed.make({ exit: REFUSED, message: `${file}: ${issue.message}` }),
      ),
    ),
  );
});

const configOf = Effect.fn("configOf")(function* configOf(given: Option.Option<string>) {
  const fs = yield* FileSystem.FileSystem;
  const found = yield* fs.exists(DEFAULT_CONFIG);
  const fallback = Option.some(DEFAULT_CONFIG).pipe(Option.filter(() => found));
  return yield* given.pipe(
    Option.orElse(() => fallback),
    Option.match({
      onNone: () => Effect.orDie(decodeConfig("{}")),
      onSome: (file) => configAt(file),
    }),
  );
});

const settingsOf = (config: ConfigValues): Settings => ({
  window: config.window,
  alternations: config.alternations,
  minTurn: config.minTurn,
  maxTurn: config.maxTurn,
  maxAmplitude: config.maxAmplitude,
  step: STEP,
});

const samplingOf = (config: ConfigValues): Sampling => ({
  step: STEP,
  minLength: config.minLength,
  ignore: config.ignore,
});

/** @hime5 art-workflow.sheet-lint-wobble.drawing */
interface Drawing {
  readonly svg: string;
  readonly sampled: Sampled;
  readonly flagged: readonly (readonly Point[])[];
}

const polylineOf = (points: readonly Point[]): string => {
  const coordinates = pipe(
    points,
    Arr.map((point) => `${point.x},${point.y}`),
    Arr.join(" "),
  );
  return `<polyline points="${coordinates}" fill="none" stroke="#00ff3c" stroke-width="5" stroke-opacity="0.85" stroke-linecap="round"/>`;
};

const drawFlagged = Effect.fn("drawFlagged")(function* drawFlagged(
  page: Page,
  drawing: Drawing,
  output: string,
) {
  const { width, height } = drawing.sampled;
  const overlay = pipe(drawing.flagged, Arr.map(polylineOf), Arr.join(""));
  const html = `<html><body style="margin:0;position:relative">${drawing.svg}<svg style="position:absolute;left:0;top:0" width="${width}" height="${height}">${overlay}</svg></body></html>`;
  yield* inBrowser(() => page.setContent(html));
  yield* inBrowser(() =>
    page.setViewportSize({ width: Math.ceil(width), height: Math.ceil(height) }),
  );
  yield* inBrowser(() => page.screenshot({ path: output }));
});

/** @hime5 art-workflow.sheet-lint-wobble.open-page */
const openPage = Effect.acquireRelease(
  inBrowser(() => chromium.launch()),
  (browser) => Effect.promise(() => browser.close()),
).pipe(Effect.flatMap((browser) => inBrowser(() => browser.newPage())));

const summaryOf = (sampled: Sampled, wobbles: readonly Wobble[]): unknown => {
  const total = Num.sumAll(
    pipe(
      sampled.shapes,
      Arr.map((shape) => shape.length),
    ),
  );
  const wobbly = Num.sumAll(
    pipe(
      wobbles,
      Arr.map((wobble) => wobble.length),
    ),
  );
  return {
    ignored: sampled.ignored,
    checked: sampled.shapes.length,
    wobblyElements: pipe(
      wobbles,
      Arr.countBy((wobble) => Arr.isReadonlyArrayNonEmpty(wobble.flagged)),
    ),
    wobblyWindows: pipe(
      wobbles,
      Arr.flatMap((wobble) => wobble.flagged),
    ).length,
    wobblyPercentOfLength: Number(((PERCENT * wobbly) / Math.max(total, FOUND)).toFixed(DIGITS)),
  };
};

const verdictOf = (drawing: Drawing): Effect.Effect<void, LintFailed> => {
  if (Arr.isReadonlyArrayNonEmpty(drawing.sampled.errors)) {
    return failWith(REFUSED, Arr.join(drawing.sampled.errors, "\n"));
  }
  if (Arr.isReadonlyArrayNonEmpty(drawing.flagged)) {
    return Effect.fail(LintFailed.make({ exit: FOUND, message: "wobbly lines found" }));
  }
  return Effect.void;
};

/** @hime5 art-workflow.sheet-lint-wobble.options */
interface Options {
  readonly input: string;
  readonly output: Option.Option<string>;
  readonly config: Option.Option<string>;
}

const judged = Effect.fn("judged")(function* judged(
  svg: string,
  sampled: Sampled,
  config: ConfigValues,
) {
  const wobbles = pipe(
    sampled.shapes,
    Arr.map((shape) => analyze(shape.points, settingsOf(config))),
  );
  const summary = yield* Effect.orDie(encodeJson(summaryOf(sampled, wobbles)));
  yield* Console.log(summary);
  const flagged = pipe(
    wobbles,
    Arr.flatMap((wobble) => wobble.flagged),
  );
  return { svg, sampled, flagged } satisfies Drawing;
});

const lint = Effect.fn("lint")(function* lint(options: Options) {
  const fs = yield* FileSystem.FileSystem;
  const config = yield* configOf(options.config);
  const svg = yield* fs.readFileString(options.input);
  const page = yield* openPage;
  const sampled = yield* sampleSvg(page, svg, samplingOf(config));
  const drawing = yield* judged(svg, sampled, config);
  yield* Option.match(options.output, {
    onNone: () => Effect.void,
    onSome: (output) => drawFlagged(page, drawing, output),
  });
  yield* verdictOf(drawing);
}, Effect.scoped);

/** @hime5 art-workflow.sheet-lint-wobble.command */
const command = Command.make(
  "lint-wobble",
  {
    input: Argument.File("input", { mustExist: true }).pipe(
      Argument.withDescription("The SVG to check"),
    ),
    output: Argument.File("output").pipe(
      Argument.withDescription("The PNG that marks the wobbly stretches"),
      Argument.optional,
    ),
    config: Flag.File("config", { mustExist: true }).pipe(
      Flag.withDescription(`The settings file, ${DEFAULT_CONFIG} when present`),
      Flag.optional,
    ),
  },
  lint,
);

command.pipe(Command.run({ version: VERSION }), runMain("art-workflow"));
