import type { SessionMessage } from "claude-code";

import { resultsOf } from "./compaction-types.js";
import { numberOption } from "./options.js";
import type { Options } from "./options.js";
import { MIN_OUTPUT_TOKENS } from "./output-classify.js";
import {
  Array as Arr,
  Option,
  Predicate,
  Record as Rec,
  String as Str,
  pipe,
} from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-bash-config.goal-messages */
const GOAL_MESSAGES = 3;
/** @hime5 cc-jev-pruner.hooks-bash-config.goal-message-chars */
const GOAL_MESSAGE_CHARS = 500;
/** @hime5 cc-jev-pruner.hooks-bash-config.first */
const FIRST = 0;
/** @hime5 cc-jev-pruner.hooks-bash-config.none */
const NONE = 0;

/** @hime5 cc-jev-pruner.hooks-bash-config.bash-config */
export interface BashConfig {
  readonly chunkChars: number;
  readonly diagnostics: boolean;
  readonly chunkLines: number;
  readonly keepThreshold: number;
  readonly maxStateTokens: number;
  readonly maxScoringRequests: number;
  readonly minTokens: number;
  readonly persistedOutputs: boolean;
  readonly persistedMaxChars: number;
}

const DEFAULTS: BashConfig = {
  chunkChars: 0,
  diagnostics: false,
  chunkLines: 20,
  keepThreshold: 0.5,
  maxStateTokens: 25_000,
  maxScoringRequests: 11,
  minTokens: MIN_OUTPUT_TOKENS,
  persistedOutputs: true,
  persistedMaxChars: 8000,
};

const numberOf = (options: Options, key: keyof BashConfig): number =>
  Option.getOrElse(numberOption(options, key), () => Number(DEFAULTS[key]));

const booleanOf = (options: Options, key: "diagnostics" | "persistedOutputs"): boolean =>
  pipe(
    Rec.get(options, key),
    Option.filter((value) => Predicate.isBoolean(value)),
    Option.getOrElse(() => DEFAULTS[key]),
  );

export const resolveBashConfig = (options: Options): BashConfig => ({
  chunkChars: Math.max(NONE, numberOf(options, "chunkChars")),
  diagnostics: booleanOf(options, "diagnostics"),
  chunkLines: numberOf(options, "chunkLines"),
  keepThreshold: numberOf(options, "keepThreshold"),
  maxStateTokens: numberOf(options, "maxStateTokens"),
  maxScoringRequests: Math.max(NONE, Math.floor(numberOf(options, "maxScoringRequests"))),
  minTokens: Math.max(MIN_OUTPUT_TOKENS, numberOf(options, "minTokens")),
  persistedOutputs: booleanOf(options, "persistedOutputs"),
  persistedMaxChars: numberOf(options, "persistedMaxChars"),
});

const isUserText = (message: SessionMessage): boolean =>
  message.role === "user" &&
  Str.isNonEmpty(Str.trim(message.text)) &&
  Arr.isReadonlyArrayEmpty(resultsOf(message));

export const goalFromMessages = (messages: readonly SessionMessage[]): string =>
  pipe(
    messages,
    Arr.filter((message) => isUserText(message)),
    Arr.takeRight(GOAL_MESSAGES),
    Arr.map((message) => Str.slice(FIRST, GOAL_MESSAGE_CHARS)(message.text)),
    Arr.join("\n"),
  );
