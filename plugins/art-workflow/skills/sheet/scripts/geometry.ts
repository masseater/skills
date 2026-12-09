import type { Point } from "./wobble.ts";

/** @hime5 art-workflow.sheet-geometry.matrix */
export type Matrix = Readonly<Record<"a" | "b", number>>;

/** @hime5 art-workflow.sheet-geometry.screen-point */
export interface ScreenPoint extends Point {
  readonly matrixTransform: (matrix: Matrix) => ScreenPoint;
}

/** @hime5 art-workflow.sheet-geometry.drawn */
export interface Drawn {
  readonly id: string;
  readonly tagName: string;
  readonly dataset: { readonly wobbleReason?: string };
  readonly closest: (selectors: string) => object | null;
  readonly getTotalLength: () => number;
  readonly getScreenCTM: () => Matrix | null;
  readonly getPointAtLength: (distance: number) => ScreenPoint;
}

/** @hime5 art-workflow.sheet-geometry.length */
export interface Length {
  readonly baseVal: { readonly value: number };
}

/** @hime5 art-workflow.sheet-geometry.canvas */
export interface Canvas {
  readonly width: Length;
  readonly height: Length;
}

/** @hime5 art-workflow.sheet-geometry.tracing */
export interface Tracing {
  readonly skipped: string;
  readonly step: number;
  readonly minLength: number;
}

/** @hime5 art-workflow.sheet-geometry.shape */
export interface Shape {
  readonly length: number;
  readonly points: readonly Point[];
}

/** @hime5 art-workflow.sheet-geometry.mark */
export interface Mark {
  readonly id: string;
  readonly tag: string;
  readonly reason: string;
}

/** @hime5 art-workflow.sheet-geometry.size */
export interface Size {
  readonly width: number;
  readonly height: number;
}

export const traced = (element: Drawn, tracing: Tracing): Shape => {
  const total = element.getTotalLength();
  const matrix = element.getScreenCTM();
  if (element.closest(tracing.skipped) !== null || matrix === null) {
    return { length: total, points: [] };
  }
  const length = total * Math.hypot(matrix.a, matrix.b);
  if (length < tracing.minLength) {
    return { length, points: [] };
  }
  const count = Math.floor(length / tracing.step);
  const at = (index: number): Point => {
    const point = element.getPointAtLength((total * index) / count).matrixTransform(matrix);
    return { x: point.x, y: point.y };
  };
  return {
    length,
    points: [...Array.from({ length: count }, (_unused, index) => at(index)), at(count)],
  };
};

export const markOf = (element: Drawn): Mark => ({
  id: element.id,
  tag: element.tagName,
  reason: element.dataset.wobbleReason ?? "",
});

export const sizeOf = (canvas: Canvas): Size => ({
  width: canvas.width.baseVal.value,
  height: canvas.height.baseVal.value,
});
