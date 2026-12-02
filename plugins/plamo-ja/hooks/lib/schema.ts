import { isRecord } from "@r_masseater/masseater-utils/plugin-kit";

export interface TranslationPair { en: string; ja: string }

export interface MessageState {
  fence: string | null;
  done: Record<string, string>;
}

export function emptyMessageState(): MessageState {
  return { fence: null, done: {} };
}

export interface GlossaryEntry { source: string; target: string }

function fail(what: string): never {
  throw new TypeError(`plamo-ja: unexpected ${what}`);
}

export function parseTranslationPair(value: unknown): TranslationPair {
  if (isRecord(value) && typeof value.en === "string" && typeof value.ja === "string") {
    return { en: value.en, ja: value.ja };
  }
  return fail("history entry");
}

export function parseMessageState(value: unknown): MessageState {
  if (!isRecord(value) || !(value.fence === null || typeof value.fence === "string")) {
    return fail("message state");
  }
  const done: Record<string, string> = {};
  if (isRecord(value.done)) {
    for (const [key, shown] of Object.entries(value.done)) {
      if (typeof shown === "string") {done[key] = shown;}
    }
  }
  return { fence: value.fence, done };
}

export function parseGlossary(value: unknown): GlossaryEntry[] {
  if (!Array.isArray(value)) {return fail("glossary");}
  return value.map((entry) =>
    isRecord(entry) && typeof entry.source === "string" && typeof entry.target === "string"
      ? { source: entry.source, target: entry.target }
      : fail("glossary entry"),
  );
}

export function parseCompletionContent(value: unknown): string {
  const choice = isRecord(value) && Array.isArray(value.choices) ? value.choices[0] : undefined;
  const message = isRecord(choice) ? choice.message : undefined;
  if (isRecord(message) && typeof message.content === "string") {return message.content;}
  return fail("completion response");
}
