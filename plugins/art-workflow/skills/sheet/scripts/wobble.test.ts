import { describe, expect, it } from "@effect/vitest";
import { Array as Arr } from "effect";

import { analyze } from "./wobble.ts";
import type { Point, Settings } from "./wobble.ts";

const SETTINGS: Settings = {
  window: 40,
  alternations: 3,
  minTurn: 0.06,
  maxTurn: 0.6,
  maxAmplitude: 6,
  step: 1.5,
};

/** @hime5 art-workflow.sheet-wobble-test.samples */
const SAMPLES = 120;
/** @hime5 art-workflow.sheet-wobble-test.flat */
const FLAT = 0;
/** @hime5 art-workflow.sheet-wobble-test.small */
const SMALL = 0.5;
/** @hime5 art-workflow.sheet-wobble-test.large */
const LARGE = 40;
/** @hime5 art-workflow.sheet-wobble-test.short-period */
const SHORT_PERIOD = 2;
/** @hime5 art-workflow.sheet-wobble-test.long-period */
const LONG_PERIOD = 30;

const wave = (amplitude: number, period: number): readonly Point[] =>
  Arr.makeBy(SAMPLES, (index) => ({
    x: index * SETTINGS.step,
    y: amplitude * Math.sin(index / period),
  }));

describe("analyze", () => {
  it("flags a line that keeps changing direction in small steps", () => {
    const { flagged } = analyze(wave(SMALL, SHORT_PERIOD), SETTINGS);

    expect(Arr.isReadonlyArrayNonEmpty(flagged)).toBe(true);
  });

  it("passes a straight line", () => {
    expect(analyze(wave(FLAT, SHORT_PERIOD), SETTINGS)).toStrictEqual({
      flagged: [],
      length: FLAT,
    });
  });

  it("passes a wave drawn on purpose with wide swings", () => {
    expect(analyze(wave(LARGE, LONG_PERIOD), SETTINGS)).toStrictEqual({
      flagged: [],
      length: FLAT,
    });
  });
});
