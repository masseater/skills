import {
  Array as Arr,
  Option,
  Predicate,
  Record as Rec,
  Schema,
  String as Str,
  pipe,
} from "effect";

import { choose } from "#hooks/index.ts";

/** @hime5 cc-jev-pruner.jevgrep-provider-reply.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.jevgrep-provider-reply.one */
const ONE = 1;
/** @hime5 cc-jev-pruner.jevgrep-provider-reply.second-ms */
const SECOND_MS = 1000;
/** @hime5 cc-jev-pruner.jevgrep-provider-reply.max-message */
const MAX_MESSAGE = 500;

/** @hime5 cc-jev-pruner.jevgrep-provider-reply.answers */
export type Answers = Readonly<Record<string, number>>;

const probability = (value: unknown): Option.Option<number> =>
  pipe(
    Option.some(value),
    Option.filter(Predicate.isNumber),
    Option.filter((number) => Number.isFinite(number) && number >= NONE && number <= ONE),
  );

/** @hime5 cc-jev-pruner.jevgrep-provider-reply.answer */
const Answer = Schema.Struct({ noul: Schema.optional(Schema.Unknown) });
/** @hime5 cc-jev-pruner.jevgrep-provider-reply.reply */
const Reply = Schema.Struct({ answers: Schema.Record(Schema.String, Answer) });
const decodeReply = Schema.decodeUnknownOption(Schema.fromJsonString(Reply));

const answerEntry = (
  answers: Readonly<Record<string, { readonly noul?: unknown }>>,
  id: string,
): Option.Option<readonly [string, number]> =>
  pipe(
    Rec.get(answers, id),
    Option.flatMap((answer) => probability(answer.noul)),
    Option.map((value) => [id, value] as const),
  );

export const answersIn = (text: string, ids: readonly string[]): Option.Option<Answers> =>
  pipe(
    decodeReply(text),
    Option.flatMap((reply) =>
      pipe(
        ids,
        Arr.map((id) => answerEntry(reply.answers, id)),
        Option.all,
      ),
    ),
    Option.map(Rec.fromEntries),
  );

export const validCached = (answers: Answers, ids: readonly string[]): boolean =>
  Rec.size(answers) === ids.length &&
  pipe(
    ids,
    Arr.every((id) => Rec.get(answers, id).pipe(Option.flatMap(probability), Option.isSome)),
  );

export const retryAfterMs = (raw: Option.Option<string>, now: number): number =>
  pipe(
    raw,
    Option.flatMap((text) => {
      const seconds = Number(text);
      if (Str.isNonEmpty(Str.trim(text)) && Number.isFinite(seconds) && seconds >= NONE) {
        return Option.some(seconds * SECOND_MS);
      }
      const date = Date.parse(text);
      return pipe(
        Option.some(date),
        Option.filter(Number.isFinite),
        Option.map((value) => Math.max(NONE, value - now)),
      );
    }),
    Option.getOrElse(() => SECOND_MS),
  );

/** @hime5 cc-jev-pruner.jevgrep-provider-reply.error-body */
const ErrorBody = Schema.Struct({
  message: Schema.optional(Schema.Unknown),
  error: Schema.optional(Schema.Unknown),
  detail: Schema.optional(Schema.Unknown),
});
const decodeErrorBody = Schema.decodeUnknownOption(ErrorBody);
const decodeErrorText = Schema.decodeUnknownOption(Schema.fromJsonString(ErrorBody));

const textOf = (value: unknown): Option.Option<string> =>
  pipe(Option.some(value), Option.filter(Predicate.isString));

const nestedMessage = (value: unknown): Option.Option<string> =>
  pipe(
    decodeErrorBody(value),
    Option.flatMap((body) => textOf(body.message)),
  );

const messageOf = (text: string): Option.Option<string> =>
  pipe(
    decodeErrorText(text),
    Option.flatMap((body) =>
      pipe(
        textOf(body.message),
        Option.orElse(() => textOf(body.error)),
        Option.orElse(() => nestedMessage(body.error)),
        Option.orElse(() => textOf(body.detail)),
      ),
    ),
  );

const cleaned = (message: string): string =>
  pipe(message, Str.replaceAll(/[\p{Cc}\p{Cf}]+/gu, " "), Str.trim);

export const providerMessage = (text: string, apiKey: string): Option.Option<string> =>
  pipe(
    messageOf(text),
    Option.map(cleaned),
    Option.map((safe) =>
      choose(Str.isNonEmpty(apiKey), Str.replaceAll(apiKey, "[redacted]")(safe), safe),
    ),
    Option.filter(
      (redacted) =>
        Str.isEmpty(apiKey) || !Str.includes(apiKey)(Str.replaceAll(/\s/gu, "")(redacted)),
    ),
    Option.map((redacted) => Str.slice(NONE, MAX_MESSAGE)(redacted)),
    Option.filter(Str.isNonEmpty),
  );
