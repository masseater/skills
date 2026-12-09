import { Array as Arr, Option, String as Str, pipe } from "effect";

import { choose } from "#hooks/index.ts";
import {
  backToCharacter,
  byteLength,
  bytesOf,
  decoded,
  isContinuation,
  byteAt,
  linesOf,
} from "#jevgrep/text.ts";

/** @hime5 cc-jev-pruner.jevgrep-python-preview.one */
const ONE = 1;
/** @hime5 cc-jev-pruner.jevgrep-python-preview.none */
const NONE = 0;

/** @hime5 cc-jev-pruner.jevgrep-python-preview.sampled */
export interface Sampled {
  readonly used: number;
  readonly parts: readonly string[];
  readonly seen: ReadonlySet<string>;
}

/** @hime5 cc-jev-pruner.jevgrep-python-preview.source */
export interface Source {
  readonly lines: readonly string[];
  readonly budget: number;
}

/** @hime5 cc-jev-pruner.jevgrep-python-preview.window */
export interface Window {
  readonly start: number;
  readonly end: number;
  readonly allowance: number;
  readonly basis: string;
  readonly fromEnd: boolean;
}

/** @hime5 cc-jev-pruner.jevgrep-python-preview.step */
export interface Step {
  readonly sampled: Sampled;
  readonly added: boolean;
}

const clipped = (raw: Uint8Array, limit: number, fromEnd: boolean): string => {
  let start = choose(fromEnd, Math.max(NONE, raw.length - limit), NONE);
  const end = choose(fromEnd, raw.length, Math.min(raw.length, limit));
  while (start < end && isContinuation(byteAt(raw, start))) {
    start += ONE;
  }
  const finish = choose(end < raw.length, backToCharacter(raw, { at: end, floor: start }), end);
  return decoded(raw.subarray(start, finish));
};

/** @hime5 cc-jev-pruner.jevgrep-python-preview.picked */
interface Picked {
  readonly selected: readonly string[];
  readonly partial: boolean;
}

const firstClip = (line: string, remaining: number, fromEnd: boolean): Picked => {
  const clip = clipped(bytesOf(line), remaining, fromEnd);
  return { selected: choose(clip === "", [], [clip]), partial: clip !== "" };
};

const picked = (candidates: readonly string[], remaining: number, fromEnd: boolean): Picked => {
  const selected: string[] = [];
  let size = NONE;
  for (const line of candidates) {
    const cost = byteLength(line) + Number(Arr.isReadonlyArrayNonEmpty(selected));
    if (size + cost > remaining) {
      return choose(Arr.isReadonlyArrayEmpty(selected), firstClip(line, remaining, fromEnd), {
        selected,
        partial: false,
      });
    }
    selected.push(line);
    size += cost;
  }
  return { selected, partial: false };
};

const recorded = (sampled: Sampled, identity: string, rendered: string): Sampled => ({
  used: sampled.used + byteLength(rendered),
  parts: [...sampled.parts, rendered],
  seen: new Set([...sampled.seen, identity]),
});

const FAILED = (sampled: Sampled): Step => ({ sampled, added: false });

/** @hime5 cc-jev-pruner.jevgrep-python-preview.lines */
interface Lines {
  readonly start: number;
  readonly end: number;
  readonly allowance: number;
}

const bounded = (source: Source, sampled: Sampled, window: Window): Lines => ({
  start: Math.max(ONE, window.start),
  end: Math.min(window.end, source.lines.length),
  allowance: Math.min(window.allowance, source.budget - sampled.used),
});

/** @hime5 cc-jev-pruner.jevgrep-python-preview.placement */
interface Placement {
  readonly window: Window;
  readonly lines: Lines;
  readonly pick: Picked;
}

const renderedLines = (placement: Placement, start: number, body: string): string => {
  const partial = choose(placement.pick.partial, "; partial line", "");
  const end = start + placement.pick.selected.length - ONE;
  return `--- source lines ${String(start)}-${String(end)}; ${placement.window.basis}${partial} ---\n${body}\n`;
};

const placed = (sampled: Sampled, placement: Placement): Step => {
  const { window, lines, pick } = placement;
  const start = choose(window.fromEnd, lines.end - pick.selected.length + ONE, lines.start);
  const body = Arr.join(pick.selected, "\n");
  const identity = Arr.join([String(start), String(pick.selected.length), body], "\n");
  if (sampled.seen.has(identity)) {
    return { sampled, added: true };
  }
  const rendered = renderedLines(placement, start, body);
  if (byteLength(rendered) > lines.allowance) {
    return FAILED(sampled);
  }
  return { sampled: recorded(sampled, identity, rendered), added: true };
};

export const addLines = (source: Source, sampled: Sampled, window: Window): Step => {
  if (window.start > window.end) {
    return FAILED(sampled);
  }
  const lines = bounded(source, sampled, window);
  const header = `--- source lines ${String(lines.start)}-${String(lines.end)}; ${window.basis}; may be clipped ---\n`;
  const remaining = Math.floor(lines.allowance - byteLength(header) - ONE);
  const candidates = pipe(
    source.lines,
    Arr.drop(lines.start - ONE),
    Arr.take(lines.end - lines.start + ONE),
  );
  const pick = picked(
    choose(window.fromEnd, Arr.reverse(candidates), candidates),
    remaining,
    window.fromEnd,
  );
  if (remaining <= NONE || Arr.isReadonlyArrayEmpty(pick.selected)) {
    return FAILED(sampled);
  }
  return placed(sampled, {
    window,
    lines,
    pick: { ...pick, selected: choose(window.fromEnd, Arr.reverse(pick.selected), pick.selected) },
  });
};

/** @hime5 cc-jev-pruner.jevgrep-python-preview.inline */
export interface Inline {
  readonly line: number;
  readonly startColumn: number;
  readonly endColumn: number;
  readonly allowance: number;
  readonly basis: string;
}

/** @hime5 cc-jev-pruner.jevgrep-python-preview.inline-span */
interface InlineSpan {
  readonly raw: Uint8Array;
  readonly start: number;
  readonly end: number;
}

const inlineSpan = (source: Source, inline: Inline): InlineSpan => {
  const text = Option.getOrElse(Arr.get(source.lines, inline.line - ONE), () => "");
  const raw = bytesOf(text);
  return {
    raw,
    start: byteLength(Str.slice(NONE, inline.startColumn)(text)),
    end: Math.min(raw.length, byteLength(Str.slice(NONE, inline.endColumn)(text))),
  };
};

export const addInline = (source: Source, sampled: Sampled, inline: Inline): Step => {
  const { raw, start, end } = inlineSpan(source, inline);
  const allowance = Math.min(inline.allowance, source.budget - sampled.used);
  const label = (finish: number): string =>
    `--- source line ${String(inline.line)}, bytes ${String(start)}-${String(finish)}; ${inline.basis}; partial line ---\n`;
  const room = Math.floor(allowance - byteLength(label(end)) - ONE);
  const body = choose(room > NONE, clipped(raw.subarray(start, end), room, false), "");
  const identity = Arr.join([String(inline.line), String(start), body], "\n");
  if (body === "" || sampled.seen.has(identity)) {
    return { sampled, added: body !== "" };
  }
  const rendered = `${label(start + byteLength(body))}${body}\n`;
  return { sampled: recorded(sampled, identity, rendered), added: true };
};

export const sourceOf = (text: string, budget: number): Source => ({
  lines: linesOf(text),
  budget,
});
