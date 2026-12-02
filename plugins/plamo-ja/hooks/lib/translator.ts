import { Array as Arr, Effect, Option, Schema, pipe } from "effect";
import type { HttpClient } from "effect/http";

import type { Settings } from "./config.ts";
import { translate } from "./plamo.ts";
import { looksBroken } from "./render.ts";
import type { TranslateBatch } from "./render.ts";
import type { TranslationPair } from "./schema.ts";
import type { Store } from "./store.ts";
import { appendHistory, history } from "./store.ts";

export const SERVER_SLOTS = 4;

const taggedError = Schema.TaggedError;

export class BrokenTranslation extends taggedError<
  BrokenTranslation,
  { readonly brand: unique symbol }
>()("BrokenTranslation", { ja: Schema.String }) {}

export interface Untranslated {
  readonly en: string;
  readonly cause: unknown;
}

export type OnFailure = (failure: Untranslated) => Effect.Effect<void>;

const checked = (
  en: string,
  history: readonly TranslationPair[],
  settings: Settings,
): Effect.Effect<string, unknown, HttpClient.HttpClient> =>
  translate(en, history, settings).pipe(
    Effect.filterOrFail(
      (ja) => !looksBroken(en, ja),
      (ja) => BrokenTranslation.make({ ja }),
    ),
  );

const translatedOrNone = (
  en: string,
  history: readonly TranslationPair[],
  settings: Settings,
  onFailure: OnFailure,
): Effect.Effect<Option.Option<string>, never, HttpClient.HttpClient> =>
  checked(en, history, settings).pipe(
    Effect.matchEffect({
      onFailure: () => checked(en, [], settings),
      onSuccess: Effect.succeed,
    }),
    Effect.matchEffect({
      onFailure: (cause) => onFailure({ en, cause }).pipe(Effect.as(Option.none<string>())),
      onSuccess: (ja) => Effect.succeed(Option.some(ja)),
    }),
  );

export const translateSources = (
  sources: readonly string[],
  history: readonly TranslationPair[],
  settings: Settings,
  onFailure: OnFailure,
): Effect.Effect<readonly Option.Option<string>[], never, HttpClient.HttpClient> =>
  Effect.forEach(sources, (en) => translatedOrNone(en, history, settings, onFailure), {
    concurrency: SERVER_SLOTS,
  });

export interface Batch {
  readonly store: Store;
  readonly sessionId: string;
  readonly settings: Settings;
}

export const batchTranslator =
  (batch: Batch, onFailure: OnFailure): TranslateBatch<unknown, HttpClient.HttpClient> =>
  (sources) =>
    Effect.gen(function* translateBatch() {
      const previous = yield* history(batch.store, batch.sessionId, batch.settings.historyBudget);
      const results = yield* translateSources(sources, previous, batch.settings, onFailure);
      const pairs = pipe(
        Arr.zip(sources, results),
        Arr.flatMap(([en, ja]) =>
          Option.match(ja, { onNone: () => [], onSome: (done) => [{ en, ja: done }] }),
        ),
      );
      yield* appendHistory(batch.store, batch.sessionId, pairs);
      return pipe(
        Arr.zip(sources, results),
        Arr.map(([en, ja]) => Option.getOrElse(ja, () => en)),
      );
    });
