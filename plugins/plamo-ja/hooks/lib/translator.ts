import { Array as Arr, Effect, Option, Schema, pipe } from "effect";
import type { FileSystem, Path, PlatformError } from "effect";
import type { HttpClient } from "effect/http";

import type { Settings } from "./config.ts";
import { translate } from "./plamo.ts";
import { looksBroken } from "./render.ts";
import type { TranslateBatch } from "./render.ts";
import type { TranslationPair } from "./schema.ts";
import { appendHistory, history } from "./store.ts";
import type { Store } from "./store.ts";

/** @hime5 plamo-ja.hooks.lib.translator.server-slots */
export const SERVER_SLOTS = 4;

const taggedError = Schema.TaggedError;

export class BrokenTranslation extends taggedError<
  BrokenTranslation,
  { readonly brand: unique symbol }
>()("BrokenTranslation", { ja: Schema.String }) {}

/** @hime5 plamo-ja.hooks.lib.translator.untranslated */
export interface Untranslated {
  readonly en: string;
  readonly cause: unknown;
}

/** @hime5 plamo-ja.hooks.lib.translator.on-failure */
export type OnFailure = (failure: Untranslated) => Effect.Effect<void>;

/** @hime5 plamo-ja.hooks.lib.translator.translation */
export interface Translation {
  readonly settings: Settings;
  readonly onFailure: OnFailure;
}

/** @hime5 plamo-ja.hooks.lib.translator.translate-failure */
type TranslateFailure = Effect.Error<ReturnType<typeof translate>> | BrokenTranslation;

const checked = (
  en: string,
  previous: readonly TranslationPair[],
  settings: Settings,
): Effect.Effect<string, TranslateFailure, HttpClient.HttpClient> =>
  translate(en, previous, settings).pipe(
    Effect.filterOrFail(
      (ja) => !looksBroken(en, ja),
      (ja) => BrokenTranslation.make({ ja }),
    ),
  );

const translatedOrNone = (
  en: string,
  previous: readonly TranslationPair[],
  translation: Translation,
): Effect.Effect<Option.Option<string>, never, HttpClient.HttpClient> =>
  checked(en, previous, translation.settings).pipe(
    Effect.matchEffect({
      onFailure: () => checked(en, [], translation.settings),
      onSuccess: Effect.succeed,
    }),
    Effect.matchEffect({
      onFailure: (cause) =>
        translation.onFailure({ en, cause }).pipe(Effect.as(Option.none<string>())),
      onSuccess: Effect.succeedSome,
    }),
  );

/** @internal */
export const translateSources = (
  sources: readonly string[],
  previous: readonly TranslationPair[],
  translation: Translation,
): Effect.Effect<readonly Option.Option<string>[], never, HttpClient.HttpClient> =>
  Effect.forEach(sources, (en) => translatedOrNone(en, previous, translation), {
    concurrency: SERVER_SLOTS,
  });

/** @hime5 plamo-ja.hooks.lib.translator.batch */
export interface Batch {
  readonly store: Store;
  readonly sessionId: string;
  readonly settings: Settings;
}

/**
 * @hime5 plamo-ja.hooks.lib.translator.batch-needs
 * @internal
 */
export type BatchNeeds = HttpClient.HttpClient | FileSystem.FileSystem | Path.Path;

const pairsOf = (
  sources: readonly string[],
  results: readonly Option.Option<string>[],
): readonly TranslationPair[] =>
  pipe(
    Arr.zip(sources, results),
    Arr.flatMap(([en, ja]) =>
      Option.match(ja, { onNone: () => [], onSome: (done) => [{ en, ja: done }] }),
    ),
  );

const shownOf = (
  sources: readonly string[],
  results: readonly Option.Option<string>[],
): readonly string[] =>
  pipe(
    Arr.zip(sources, results),
    Arr.map(([en, ja]) => Option.getOrElse(ja, () => en)),
  );

/** @internal */
export const batchTranslator =
  (
    batch: Batch,
    onFailure: OnFailure,
  ): TranslateBatch<PlatformError.PlatformError | Schema.SchemaError, BatchNeeds> =>
  (sources) =>
    Effect.gen(function* translateBatch() {
      const previous = yield* history(batch.store, batch.sessionId, batch.settings.historyBudget);
      const translation = { settings: batch.settings, onFailure };
      const results = yield* translateSources(sources, previous, translation);
      yield* appendHistory(batch.store, batch.sessionId, pairsOf(sources, results));
      return shownOf(sources, results);
    });
