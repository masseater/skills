import { Array as Arr, Duration, Effect, Option, Schema, String as Str, pipe } from "effect";
import { HttpClient, HttpClientRequest } from "effect/http";

import { Completion } from "./schema.ts";
import type { GlossaryEntry, TranslationPair } from "./schema.ts";

/** @hime5 plamo-ja.hooks.lib.plamo.form */
export type Form = "plain" | "polite";

/** @hime5 plamo-ja.hooks.lib.plamo.plamo-options */
export interface PlamoOptions {
  readonly url: string;
  readonly context: string;
  readonly glossary: readonly GlossaryEntry[];
  readonly form: Option.Option<Form>;
  readonly timeout: Duration.Duration;
}

/** @hime5 plamo-ja.hooks.lib.plamo.stop-tokens */
const STOP_TOKENS = ["<|plamo:tag|>", "<|plamo:bos|>"];
/** @hime5 plamo-ja.hooks.lib.plamo.max-tokens */
const MAX_TOKENS = 8192;
/** @hime5 plamo-ja.hooks.lib.plamo.tokens-per-character */
const TOKENS_PER_CHARACTER = 3;
/** @hime5 plamo-ja.hooks.lib.plamo.token-margin */
const TOKEN_MARGIN = 256;
/** @hime5 plamo-ja.hooks.lib.plamo.health-timeout-seconds */
const HEALTH_TIMEOUT_SECONDS = 3;
/** @hime5 plamo-ja.hooks.lib.plamo.health-timeout */
const HEALTH_TIMEOUT = Duration.seconds(HEALTH_TIMEOUT_SECONDS);

/** @hime5 plamo-ja.hooks.lib.plamo.model-alias */
export const MODEL_ALIAS = "plamo-3-translate";

/** @hime5 plamo-ja.hooks.lib.plamo.default-context */
export const DEFAULT_CONTEXT =
  "Replies from an AI coding assistant (Claude Code) to a Japanese software developer in a terminal. " +
  "Keep technical terms, file paths, commands, identifiers and inline code unchanged.";

const decodeCompletion = Schema.decodeUnknownEffect(Completion);

/** @hime5 plamo-ja.hooks.lib.plamo.message */
const Message = Schema.Struct({ role: Schema.String, content: Schema.String });

/** @hime5 plamo-ja.hooks.lib.plamo.request */
const Request = Schema.Struct({
  model: Schema.String,
  messages: Schema.Array(Message),
  temperature: Schema.Finite,
  max_tokens: Schema.Finite,
  stop: Schema.Array(Schema.String),
  cache_prompt: Schema.Boolean,
  chat_template_kwargs: Schema.Record(Schema.String, Schema.Unknown),
});

const messagesOf = (
  en: string,
  history: readonly TranslationPair[],
): readonly (typeof Message.Type)[] => [
  ...pipe(
    history,
    Arr.flatMap((pair) => [
      { role: "user", content: pair.en },
      { role: "assistant", content: pair.ja },
    ]),
  ),
  { role: "user", content: en },
];

const kwargsOf = (options: PlamoOptions): Readonly<Record<string, unknown>> => ({
  source_lang: "en",
  target_lang: "ja",
  context: options.context,
  ...(Arr.isReadonlyArrayNonEmpty(options.glossary) && { glossary: options.glossary }),
  ...Option.match(options.form, { onNone: () => ({}), onSome: (form) => ({ form }) }),
});

const requestOf = (
  en: string,
  history: readonly TranslationPair[],
  options: PlamoOptions,
): typeof Request.Type => ({
  model: MODEL_ALIAS,
  messages: messagesOf(en, history),
  temperature: 0,
  max_tokens: Math.min(MAX_TOKENS, en.length * TOKENS_PER_CHARACTER + TOKEN_MARGIN),
  stop: STOP_TOKENS,
  cache_prompt: true,
  chat_template_kwargs: kwargsOf(options),
});

/** @internal */
export const translate = Effect.fn("translate")(function* translate(
  en: string,
  history: readonly TranslationPair[],
  options: PlamoOptions,
) {
  const client = (yield* HttpClient.HttpClient).pipe(HttpClient.filterStatusOk);
  const request = yield* HttpClientRequest.post(`${options.url}/v1/chat/completions`).pipe(
    HttpClientRequest.schemaBodyJson(Request)(requestOf(en, history, options)),
  );
  const response = yield* client.execute(request).pipe(Effect.timeout(options.timeout));
  const body = yield* response.json;
  const completion = yield* decodeCompletion(body);
  return Str.trim(Arr.headNonEmpty(completion.choices).message.content);
});

/** @internal */
export const isServerUp = (url: string): Effect.Effect<boolean, never, HttpClient.HttpClient> =>
  HttpClient.HttpClient.pipe(
    Effect.flatMap((client) => HttpClient.filterStatusOk(client).get(`${url}/health`)),
    Effect.as(true),
    Effect.timeout(HEALTH_TIMEOUT),
    Effect.orElseSucceed(() => false),
  );
