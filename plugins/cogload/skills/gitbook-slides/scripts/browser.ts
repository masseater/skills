import { createRequire } from "node:module";

import { Effect, Predicate, Schema } from "effect";

export interface Viewport {
  readonly width: number;
  readonly height: number;
}

export interface Shot {
  readonly screenshot: () => Promise<Uint8Array>;
}

export interface BrowserPage {
  readonly goto: (url: string, options: { readonly waitUntil: "networkidle" }) => Promise<unknown>;
  readonly emulateMedia: (options: { readonly media: "print" | "screen" }) => Promise<void>;
  readonly locator: (selector: string) => { readonly all: () => Promise<readonly Shot[]> };
  readonly setViewportSize: (size: Viewport) => Promise<void>;
  readonly setContent: (html: string) => Promise<void>;
  readonly screenshot: (options: {
    readonly path: string;
    readonly fullPage: boolean;
  }) => Promise<unknown>;
  readonly pdf: (options: {
    readonly path: string;
    readonly width: string;
    readonly height: string;
    readonly printBackground: boolean;
    readonly preferCSSPageSize: boolean;
  }) => Promise<unknown>;
}

interface Browser {
  readonly newPage: (options: { readonly viewport?: Viewport }) => Promise<BrowserPage>;
  readonly close: () => Promise<void>;
}

interface Playwright {
  readonly chromium: { readonly launch: () => Promise<Browser> };
}

const taggedError = Schema.TaggedError;

export class BrowserFailed extends taggedError<BrowserFailed, { readonly brand: unique symbol }>()(
  "BrowserFailed",
  { reason: Schema.String },
) {}

const isPlaywright = (value: unknown): value is Playwright =>
  Predicate.hasProperty(value, "chromium") && Predicate.hasProperty(value.chromium, "launch");

export const browserCall = <Value>(
  run: () => Promise<Value>,
): Effect.Effect<Value, BrowserFailed> =>
  Effect.tryPromise({
    try: run,
    catch: (failure) => BrowserFailed.make({ reason: String(failure) }),
  });

const playwright = Effect.fn("playwright")(function* playwright() {
  const loaded = yield* Effect.try({
    try: (): unknown => createRequire(import.meta.url)("playwright"),
    catch: (failure) => BrowserFailed.make({ reason: String(failure) }),
  });
  if (!isPlaywright(loaded)) {
    return yield* BrowserFailed.make({ reason: "playwright does not export chromium" });
  }
  return loaded;
});

export const pageScoped = Effect.fn("pageScoped")(function* pageScoped(viewport: Viewport) {
  const { chromium } = yield* playwright();
  const browser = yield* Effect.acquireRelease(
    browserCall(() => chromium.launch()),
    (opened) => browserCall(() => opened.close()).pipe(Effect.ignore()),
  );
  return yield* browserCall(() => browser.newPage({ viewport }));
});

export const SLIDE = { width: 1920, height: 1080 } as const;

export const printedDeck = Effect.fn("printedDeck")(function* printedDeck(htmlPath: string) {
  const page = yield* pageScoped(SLIDE);
  yield* browserCall(() => page.goto(`file://${htmlPath}`, { waitUntil: "networkidle" }));
  yield* browserCall(() => page.emulateMedia({ media: "print" }));
  return page;
});
