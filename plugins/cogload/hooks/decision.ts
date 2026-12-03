import type { HttpInit } from "claude-code";

import { Engine, now } from "./engine.ts";
import type { EnvName } from "./engine.ts";
import {
  Array as Arr,
  Effect,
  Number as Num,
  Option,
  Predicate,
  Record as Rec,
  Result,
  Schema,
  String as Str,
  pipe,
} from "./vendor/effect.js";

export interface ChoiceQuestion {
  readonly type: "choice";
  readonly instructions: string;
  readonly criteria: Readonly<Record<string, string>>;
}

const ChoiceAnswerSchema = Schema.Struct({
  choice: Schema.String,
  probabilities: Schema.optional(Schema.Record(Schema.String, Schema.Finite)),
});

export type ChoiceAnswer = typeof ChoiceAnswerSchema.Type;

export type Answers = Readonly<Record<string, ChoiceAnswer>>;

export interface Decided {
  readonly answers: Answers;
  readonly ms: number;
  readonly chars: number;
}

export interface Gateway {
  readonly account: string;
  readonly token: string;
  readonly gateway: string;
}

export type Snippets = Readonly<Record<string, string>>;
export type Questions = Readonly<Record<string, ChoiceQuestion>>;
type Part = readonly (readonly [string, ChoiceQuestion])[];

const taggedError = Schema.TaggedError;

class FetchFailed extends taggedError<FetchFailed, { readonly brand: unique symbol }>()(
  "FetchFailed",
  { cause: Schema.Unknown },
) {}

const MODEL = "@cf/cloudflare/clef-flash";
const MAX_QUESTIONS = 64;
const DEFAULT_GATEWAY = "default";

const AnswerRecord = Schema.Record(Schema.String, Schema.Unknown);
const Envelope = Schema.Struct({ result: Schema.Struct({ answers: AnswerRecord }) });
const decodeEnvelope = Schema.decodeUnknownOption(Schema.fromJsonString(Envelope));
const decodeAnswer = Schema.decodeUnknownOption(ChoiceAnswerSchema);
const encodeJson = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));

const toJson = (value: unknown): Effect.Effect<string> => Effect.orDie(encodeJson(value));

const validAnswers = (answers: Readonly<Record<string, unknown>>): Answers =>
  Rec.filterMap(answers, (answer) =>
    Option.match(decodeAnswer(answer), {
      onNone: () => Result.failVoid,
      onSome: (decoded) => Result.succeed(decoded),
    }),
  );

export const answersOf = (text: string): Option.Option<Answers> =>
  pipe(
    decodeEnvelope(text),
    Option.map(({ result }) => validAnswers(result.answers)),
  );

const filled = (value: unknown): Option.Option<string> =>
  pipe(
    Option.liftPredicate(value, Predicate.isString),
    Option.map((text) => Str.trim(text)),
    Option.filter((text) => Str.isNonEmpty(text)),
  );

interface Asked {
  readonly answers: Answers;
  readonly chars: number;
}

const requestOf = Effect.fn("requestOf")(function* requestOf(gateway: Gateway, body: string) {
  const metadata = yield* toJson({ tool: "cogload" });
  return {
    method: "POST",
    headers: {
      authorization: `Bearer ${gateway.token}`,
      "content-type": "application/json",
      "cf-aig-gateway-id": gateway.gateway,
      "cf-aig-metadata": metadata,
    },
    body,
  } satisfies HttpInit;
});

interface Open {
  readonly gateway: Gateway;
  readonly snippets: Snippets;
}

const askPart = Effect.fn("askPart")(function* askPart(open: Open, part: Part) {
  const engine = yield* Engine;
  const { gateway, snippets } = open;
  const body = yield* toJson({
    model: "clef-flash",
    state: { snippets },
    questions: Rec.fromEntries(part),
  });
  const url = `https://api.cloudflare.com/client/v4/accounts/${gateway.account}/ai/run/${MODEL}`;
  const init = yield* requestOf(gateway, body);
  const response = yield* Effect.option(
    Effect.tryPromise({
      try: () => engine.fetch(url, init),
      catch: (cause) => FetchFailed.make({ cause }),
    }),
  );
  return pipe(
    response,
    Option.filter(({ ok }) => ok),
    Option.flatMap(({ text }) => answersOf(text)),
    Option.map((answers): Asked => ({ answers, chars: body.length })),
  );
});

const merged = (parts: readonly Asked[], ms: number): Decided => ({
  answers: pipe(
    parts,
    Arr.flatMap(({ answers }) => Rec.toEntries(answers)),
    Rec.fromEntries,
  ),
  ms,
  chars: pipe(
    parts,
    Arr.map(({ chars }) => chars),
    Num.sumAll,
  ),
});

const decideWith = Effect.fn("decideWith")(function* decideWith(open: Open, questions: Questions) {
  const startedAt = yield* now();
  const chunks = Arr.chunksOf(Rec.toEntries(questions), MAX_QUESTIONS);
  const asks = pipe(
    chunks,
    Arr.map((part) => askPart(open, part)),
  );
  const parts = yield* Effect.all(asks, { concurrency: 1 });
  const endedAt = yield* now();
  return Option.map(Option.all(parts), (all) => merged(all, endedAt - startedAt));
});

export interface Asking {
  readonly snippets: Snippets;
  readonly questions: Questions;
}

export const decide = (
  gateway: Option.Option<Gateway>,
  { snippets, questions }: Asking,
): Effect.Effect<Option.Option<Decided>, never, Engine> =>
  Option.match(gateway, {
    onNone: () => Effect.succeedNone,
    onSome: (found) => decideWith({ gateway: found, snippets }, questions),
  });

export type Options = Readonly<Record<string, unknown>>;

const fromEnv = Effect.fn("fromEnv")(function* fromEnv(names: readonly EnvName[]) {
  const engine = yield* Engine;
  const values = yield* Effect.promise(() => engine.env());
  return Option.firstSomeOf(
    pipe(
      names,
      Arr.map((name) => filled(values[name])),
    ),
  );
});

const settingOf = (
  value: unknown,
  names: readonly EnvName[],
): Effect.Effect<Option.Option<string>, never, Engine> =>
  Option.match(filled(value), {
    onNone: () => fromEnv(names),
    onSome: (text) => Effect.succeedSome(text),
  });

export const gatewayFrom = Effect.fn("gatewayFrom")(function* gatewayFrom(options: Options) {
  const account = yield* settingOf(options.cloudflare_account_id, [
    "CLOUDFLARE_ACCOUNT_ID",
    "CF_PERSONAL_ACCOUNT_ID",
  ]);
  const token = yield* settingOf(options.cloudflare_api_token, [
    "CLOUDFLARE_API_TOKEN",
    "CF_PERSONAL_API_TOKEN",
  ]);
  const gateway = yield* settingOf(options.cloudflare_ai_gateway, ["CLOUDFLARE_AI_GATEWAY"]);
  return Option.map(Option.all({ account, token }), (found): Gateway => ({
    ...found,
    gateway: Option.getOrElse(gateway, () => DEFAULT_GATEWAY),
  }));
});

export const choiceOf = (
  instructions: string,
  criteria: Readonly<Record<string, string>>,
): ChoiceQuestion => ({ type: "choice", instructions, criteria });
