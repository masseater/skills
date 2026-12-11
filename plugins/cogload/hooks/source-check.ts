import type { SessionMessage } from "claude-code";

import { choiceOf, decide, gatewayFrom } from "./decision.ts";
import type { Answers, ChoiceQuestion, Decided } from "./decision.ts";
import { Engine, now, pluginName } from "./engine.ts";
import { record } from "./measure.ts";
import {
  Array as Arr,
  Effect,
  Number as Num,
  Option,
  Predicate,
  Record as Rec,
  String as Str,
  pipe,
} from "./vendor/effect.js";

/** @hime5 cogload.hooks.source-check.confident */
export const CONFIDENT = 0.7;
/** @hime5 cogload.hooks.source-check.unsure */
const UNSURE = 0;
/** @hime5 cogload.hooks.source-check.max-urls */
const MAX_URLS = 12;
/** @hime5 cogload.hooks.source-check.request-chars */
const REQUEST_CHARS = 1500;
/** @hime5 cogload.hooks.source-check.excerpt-chars */
const EXCERPT_CHARS = 500;
/** @hime5 cogload.hooks.source-check.start */
const START = 0;
/** @hime5 cogload.hooks.source-check.step */
const STEP = 1;
/** @hime5 cogload.hooks.source-check.last-index */
const LAST_INDEX = -1;
/** @hime5 cogload.hooks.source-check.url-delimiters */
const URL_DELIMITERS: ReadonlySet<string> = new Set([
  " ",
  "\t",
  "\n",
  "\r",
  ")",
  "]",
  ">",
  '"',
  "'",
  "`",
  "<",
  "（",
  "）",
  "」",
  "』",
  "。",
  "、",
]);
/** @hime5 cogload.hooks.source-check.trailing-chars */
const TRAILING_CHARS: ReadonlySet<string> = new Set([
  ".",
  ",",
  ";",
  ":",
  "!",
  "?",
  "。",
  "、",
  "」",
  "』",
  "）",
]);

/** @hime5 cogload.hooks.source-check.page */
export interface Page {
  readonly url: string;
  readonly excerpt: string;
}

/** @hime5 cogload.hooks.source-check.turn */
export interface Turn {
  readonly request: string;
  readonly answer: string;
  readonly fetched: readonly Page[];
}

const nextUrlStart = (text: string, from: number): Option.Option<number> => {
  const rest = Str.slice(from)(text);
  const candidates = pipe(
    [Str.indexOf("http://")(rest), Str.indexOf("https://")(rest)],
    Arr.getSomes,
    Arr.map((offset) => from + offset),
  );
  if (Arr.isReadonlyArrayNonEmpty(candidates)) {
    return Option.some(Arr.min(candidates, Num.Order));
  }
  return Option.none();
};

const hasTrailingChar = (value: string): boolean =>
  value.length > START &&
  Option.exists(Str.at(value.length - STEP)(value), (char) => TRAILING_CHARS.has(char));

const readUrlAt = (text: string, start: number): readonly [Option.Option<string>, number] => {
  let end = start;
  while (end < text.length && !URL_DELIMITERS.has(text[end] ?? "")) {
    end += STEP;
  }
  let candidate = Str.slice(start, end)(text);
  while (hasTrailingChar(candidate)) {
    candidate = Str.slice(START, LAST_INDEX)(candidate);
  }
  return [
    Option.liftPredicate(candidate, (value) => URL.canParse(value)),
    Math.max(end, start + STEP),
  ];
};

export const urlsIn = (text: string): readonly string[] => {
  const found: string[] = [];
  let next = nextUrlStart(text, START);
  while (Option.isSome(next)) {
    const [candidate, cursor] = readUrlAt(text, next.value);
    if (Option.isSome(candidate)) {
      found.push(candidate.value);
    }
    next = nextUrlStart(text, cursor);
  }
  return found;
};

const parseUrl = Option.liftThrowable((url: string) => new URL(url));

const isRemote = (url: string): boolean =>
  pipe(
    parseUrl(url),
    Option.exists(({ hostname }) => Str.includes(".")(hostname)),
  );

const hasText =
  (role: SessionMessage["role"]) =>
  (message: SessionMessage): boolean =>
    message.role === role && Str.isNonEmpty(message.text);

const pagesIn = (message: SessionMessage): readonly (readonly [string, string])[] =>
  pipe(
    message.toolUses,
    Arr.filter((use) => use.tool !== "Artifact"),
    Arr.flatMap((use) =>
      pipe(
        Option.liftPredicate(use.input.url, Predicate.isString),
        Option.filter((url) => isRemote(url)),
        Option.map((url) => [url, Str.slice(START, EXCERPT_CHARS)(use.text ?? "")] as const),
        Option.toArray,
      ),
    ),
  );

const lastTurn = (messages: readonly SessionMessage[]): readonly SessionMessage[] =>
  pipe(
    messages,
    Arr.findLastIndex(hasText("user")),
    Option.match({
      onNone: () => messages,
      onSome: (start) => Arr.drop(messages, start),
    }),
  );

export const turnOf = (
  messages: readonly SessionMessage[],
  lastAnswer: Option.Option<string>,
): Turn => {
  const turn = lastTurn(messages);
  const request = pipe(
    Arr.head(turn),
    Option.filter(({ role }) => role === "user"),
    Option.match({ onNone: () => "", onSome: ({ text }) => text }),
  );
  const fetched = pipe(
    turn,
    Arr.flatMap((message) => pagesIn(message)),
    Rec.fromEntries,
    Rec.toEntries,
    Arr.map(([url, excerpt]): Page => ({ url, excerpt })),
  );
  const answer = Option.getOrElse(lastAnswer, () =>
    pipe(
      turn,
      Arr.findLast(hasText("assistant")),
      Option.match({ onNone: () => "", onSome: ({ text }) => text }),
    ),
  );
  return { request, answer, fetched };
};

export const candidatesOf = (turn: Turn): readonly Page[] => {
  const given = urlsIn(turn.request);
  const fetched = pipe(
    turn.fetched,
    Arr.map(({ url }) => url),
  );
  const cited = pipe(
    urlsIn(turn.answer),
    Arr.filter((url) => isRemote(url) && !Arr.contains(fetched, url)),
    Arr.map((url) => ({ url, excerpt: "" })),
  );
  return pipe(
    [...turn.fetched, ...cited],
    Arr.map(({ url, excerpt }) => [url, excerpt] as const),
    Rec.fromEntries,
    Rec.toEntries,
    Arr.filter(([url]) => !Arr.contains(given, url)),
    Arr.take(MAX_URLS),
    Arr.map(([url, excerpt]) => ({ url, excerpt })),
  );
};

/** @hime5 cogload.hooks.source-check.source-criteria */
const SOURCE_CRITERIA = {
  official:
    "Yes: vendor documentation, a specification or standard, the project's own repository or release notes, the vendor's own blog or announcement, or the primary source of a paper, a law or a dataset",
  third_party:
    "No: anyone else, such as a personal or company blog post, a tutorial, a news site reporting on it, a Q&A site or forum where any user can post, an aggregator, a mirror, a content farm, or an AI-generated summary",
};

const sourceInstructions = (ref: string): string =>
  `state.snippets.request is what the owner asked an AI coding agent to do. state.snippets.${ref} is a web page the agent read or cited while working: its URL, then the start of its content when the agent fetched it. Is this page written and published by the organization or project that makes or governs what it describes?`;

const refOf = (index: number): string => `u${index}`;

const snippetOf = ({ url, excerpt }: Page): string =>
  Option.match(Option.liftPredicate(excerpt, Str.isNonEmpty), {
    onNone: () => url,
    onSome: (text) => `${url}\n${text}`,
  });

const isThirdParty = (answers: Answers, index: number): boolean =>
  pipe(
    Rec.get(answers, refOf(index)),
    Option.exists(
      (answer) =>
        answer.choice === "third_party" &&
        pipe(
          Option.fromNullishOr(answer.probabilities),
          Option.flatMap(Rec.get("third_party")),
          Option.getOrElse(() => UNSURE),
        ) >= CONFIDENT,
    ),
  );

const questionsOf = (candidates: readonly Page[]): Readonly<Record<string, ChoiceQuestion>> =>
  pipe(
    candidates,
    Arr.map((_page, index) => {
      const ref = refOf(index);
      return [ref, choiceOf(sourceInstructions(ref), SOURCE_CRITERIA)] as const;
    }),
    Rec.fromEntries,
  );

const snippetsOf = (turn: Turn, candidates: readonly Page[]): Readonly<Record<string, string>> =>
  pipe(
    candidates,
    Arr.map((page, index) => [refOf(index), snippetOf(page)] as const),
    Rec.fromEntries,
    Rec.set("request", Str.slice(START, REQUEST_CHARS)(turn.request)),
  );

/** @hime5 cogload.hooks.source-check.options */
export type Options = Readonly<Record<string, unknown>>;

const flaggedOf = Effect.fn("flaggedOf")(function* flaggedOf(
  candidates: readonly Page[],
  decided: Decided,
) {
  const { answers, ms, chars } = decided;
  const flagged = pipe(
    candidates,
    Arr.filter((_page, index) => isThirdParty(answers, index)),
  );
  const at = yield* now();
  const units = candidates.length;
  const dropped = flagged.length;
  yield* record({ hook: "source-check", at, ms, chars, units, dropped, isShortened: false });
  return pipe(
    flagged,
    Arr.map(({ url }) => url),
  );
});

const judge = Effect.fn("judge")(function* judge(
  options: Options,
  turn: Turn,
  candidates: readonly Page[],
) {
  const gateway = yield* gatewayFrom(options);
  const snippets = snippetsOf(turn, candidates);
  const decided = yield* decide(gateway, { snippets, questions: questionsOf(candidates) });
  return yield* Option.match(decided, {
    onNone: () => Effect.succeed<readonly string[]>([]),
    onSome: (found) => flaggedOf(candidates, found),
  });
});

export const unofficialOf = (
  options: Options,
  turn: Turn,
): Effect.Effect<readonly string[], never, Engine> => {
  const candidates = candidatesOf(turn);
  if (Arr.isReadonlyArrayEmpty(candidates)) {
    return Effect.succeed([]);
  }
  return judge(options, turn, candidates);
};

const sourceRequest = (name: string, unofficial: readonly string[]): string => {
  const list = pipe(
    unofficial,
    Arr.map((url) => `- ${url}`),
    Arr.join("\n"),
  );
  return `${name}: this turn relied on pages that do not look like official sources:\n${list}\nFor each fact you took from them, find the page of the maker or maintainer (official documentation, specification, repository or release notes), confirm the fact there and rest your answer on that source. Where no official source exists, say so in the answer. Then end the turn.`;
};

export const sourceBlock = Effect.fn("sourceBlock")(function* sourceBlock(
  options: Options,
  lastAnswer: Option.Option<string>,
) {
  const engine = yield* Engine;
  const messages = yield* Effect.promise(() => engine.messages());
  const unofficial = yield* unofficialOf(options, turnOf(messages, lastAnswer));
  const name = yield* pluginName();
  return pipe(
    Option.liftPredicate(unofficial, (urls) => Arr.isReadonlyArrayNonEmpty(urls)),
    Option.map((urls) => sourceRequest(name, urls)),
  );
});
