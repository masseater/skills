import { systemOneRequest } from "./backend.ts";
import type { JevBackend } from "./backend.ts";
import { Engine } from "./engine.ts";
import { counted } from "./request-log.ts";
import type { Tally } from "./request-log.ts";
import {
  Effect,
  Option,
  Predicate,
  Record as Rec,
  Schema,
  String as Str,
  pipe,
} from "./vendor/effect.js";

export interface NoulQuestion {
  readonly type: "noul";
  readonly instructions: string;
  readonly criteria?: { readonly true: string; readonly false: string };
}

export type Questions = Readonly<Record<string, NoulQuestion>>;

const taggedError = Schema.TaggedError;

export class JevFailed extends taggedError<JevFailed, { readonly brand: unique symbol }>()(
  "JevFailed",
  { reason: Schema.String },
) {}

const ERROR_PREVIEW = 200;
const FIRST = 0;

const Answer = Schema.Struct({ noul: Schema.optional(Schema.Unknown) });
const Response = Schema.fromJsonString(
  Schema.Struct({ answers: Schema.Record(Schema.String, Answer) }),
);
const decodeResponse = Schema.decodeUnknownOption(Response);

export type Answers = Readonly<Record<string, { readonly noul?: unknown }>>;

export const answersOf = (
  status: number,
  ok: boolean,
  text: string,
): Effect.Effect<Answers, JevFailed> => {
  if (!ok) {
    return Effect.fail(
      JevFailed.make({
        reason: `Jev request failed (${String(status)}): ${Str.slice(FIRST, ERROR_PREVIEW)(text)}`,
      }),
    );
  }
  return pipe(
    decodeResponse(text),
    Option.map((response) => response.answers),
    Effect.fromOption,
    Effect.mapError(() => JevFailed.make({ reason: "Jev response is missing answers" })),
  );
};

export const noulOf = (answers: Answers, name: string): Effect.Effect<number, JevFailed> =>
  pipe(
    Rec.get(answers, name),
    Option.flatMap((answer) => Option.fromUndefinedOr(answer.noul)),
    Option.filter((value) => Predicate.isNumber(value)),
    Option.filter((value) => Number.isFinite(value)),
    Effect.fromOption,
    Effect.mapError(() => JevFailed.make({ reason: `Invalid Jev answer for ${name}` })),
  );

export type Ask = (
  state: object,
  questions: Questions,
) => Effect.Effect<Answers, JevFailed, Engine>;

export const askerOf =
  (backend: JevBackend, tally: Tally): Ask =>
  (state, questions) =>
    Effect.gen(function* ask() {
      const engine = yield* Engine;
      const request = systemOneRequest(backend, state, questions);
      yield* counted(tally, request.body);
      const response = yield* Effect.tryPromise({
        try: () =>
          engine.fetch(request.url, {
            method: request.method,
            headers: { ...request.headers },
            body: request.body,
          }),
        catch: (failure) => JevFailed.make({ reason: String(failure) }),
      });
      return yield* answersOf(response.status, response.ok, response.text);
    });
