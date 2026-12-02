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

const VERSION = "0.0.0";
const DEFAULT_CONFIG = "wobble.config.json";
const STEP = 1.5;
const WINDOW = 40;
const ALTERNATIONS = 3;
const MIN_TURN = 0.06;
const MAX_TURN = 0.6;
const MAX_AMPLITUDE = 6;
const MIN_LENGTH = 30;
const PERCENT = 100;
const DIGITS = 2;
const FOUND = 1;
const REFUSED = 2;

type DefaultedNumber = Schema.withDecodingDefaultKey<Schema.Finite>;

const defaulted = (value: number): DefaultedNumber =>
  Schema.Finite.pipe(Schema.withDecodingDefaultKey(Effect.succeed(value)));

const Exemption = Schema.Struct({ selector: Schema.String, reason: Schema.NonEmptyString });

const Exemptions = Schema.Array(Exemption).pipe(Schema.withDecodingDefaultKey(Effect.succeed([])));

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
  return yield* Option.match(
    Option.orElse(given, () => fallback),
    {
      onNone: () => Effect.orDie(decodeConfig("{}")),
      onSome: (file) => configAt(file),
    },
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

const openPage = Effect.acquireRelease(
  inBrowser(() => chromium.launch()),
  (browser) => Effect.promise(() => browser.close()),
).pipe(Effect.flatMap((browser) => inBrowser(() => browser.newPage())));

const lengthOf = (lengths: readonly number[]): number => Num.sumAll(lengths);

const summaryOf = (sampled: Sampled, wobbles: readonly Wobble[]): unknown => {
  const total = lengthOf(
    pipe(
      sampled.shapes,
      Arr.map((shape) => shape.length),
    ),
  );
  const wobbly = lengthOf(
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

runMain("art-workflow")(Command.run(command, { version: VERSION }));
