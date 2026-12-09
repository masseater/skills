import type { ConversationMessage } from "./bash-history.ts";
import { String as Str } from "./vendor/effect.js";
import type { Option } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-output-types.trim-decision */
export type TrimDecision =
  | "below_threshold"
  | "binary"
  | "document"
  | "few_chunks"
  | "no_scoring_capacity"
  | "budget_unfit"
  | "incomplete_coverage"
  | "kept_all"
  | "pruned";

/** @hime5 cc-jev-pruner.hooks-output-types.trim-options */
export interface TrimOptions {
  readonly minTokens: number;
  readonly chunkLines: number;
  readonly chunkChars: number;
  readonly keepThreshold: number;
  readonly maxStateTokens: number;
  readonly maxChars: number;
  readonly maxScoringRequests: number;
  readonly compactMarkers: boolean;
}

export const DEFAULT_TRIM_OPTIONS: TrimOptions = {
  minTokens: 10_000,
  chunkLines: 20,
  chunkChars: 0,
  keepThreshold: 0.5,
  maxStateTokens: 25_000,
  maxChars: 0,
  maxScoringRequests: 40,
  compactMarkers: false,
};

/** @hime5 cc-jev-pruner.hooks-output-types.trim-input */
export interface TrimInput {
  readonly command: string;
  readonly goal: string;
  readonly output: string;
  readonly fullOutputPath: Option.Option<string>;
  readonly messages: readonly ConversationMessage[];
}

/** @hime5 cc-jev-pruner.hooks-output-types.trim-result */
export interface TrimResult {
  readonly output: string;
  readonly trimmed: boolean;
  readonly decision: TrimDecision;
  readonly chunks: number;
  readonly kept: number;
  readonly dropped: number;
  readonly charsBefore: number;
  readonly charsAfter: number;
  readonly scores: readonly number[];
}

/** @hime5 cc-jev-pruner.hooks-output-types.untrimmed */
export interface Untrimmed {
  readonly output: string;
  readonly chunks: number;
  readonly scores: readonly number[];
}

export const untrimmed = (decision: TrimDecision, kept: Untrimmed): TrimResult => ({
  output: kept.output,
  trimmed: false,
  decision,
  chunks: kept.chunks,
  kept: kept.chunks,
  dropped: 0,
  charsBefore: Str.length(kept.output),
  charsAfter: Str.length(kept.output),
  scores: kept.scores,
});
