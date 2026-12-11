import { Array as Arr, Effect, Option, Predicate, Schema, String as Str, pipe } from "effect";
import { parseFragment } from "parse5";
import type { DefaultTreeAdapterTypes } from "parse5";

import { rank } from "./bm25.ts";
import type { Hit } from "./bm25.ts";
import type { Listed, Skill } from "./catalog.ts";

/** @hime5 cogload.related-skills.lib.suggest.trigger */
export type Trigger = "prompt" | "tool";

/** @hime5 cogload.related-skills.lib.suggest.policy */
export interface Policy {
  readonly limit: number;
  readonly minimum: number;
  readonly ratio: number;
}

export const POLICIES: Readonly<Record<Trigger, Policy>> = {
  prompt: { limit: 8, minimum: 12, ratio: 0.3 },
  tool: { limit: 5, minimum: 23, ratio: 0.4 },
};

/** @hime5 cogload.related-skills.lib.suggest.description-chars */
const DESCRIPTION_CHARS = 120;
/** @hime5 cogload.related-skills.lib.suggest.query-chars */
const QUERY_CHARS = 4000;
/** @hime5 cogload.related-skills.lib.suggest.none */
const NONE = 0;

/** @hime5 cogload.related-skills.lib.suggest.harness-tags */
const HARNESS_TAGS: ReadonlySet<string> = new Set([
  "system-reminder",
  "system-note",
  "task-notification",
  "local-command-stdout",
]);
/** @hime5 cogload.related-skills.lib.suggest.spaces */
const SPACES = /\s+/gu;

/** @hime5 cogload.related-skills.lib.suggest.empty-string */
const emptyString = Schema.String.pipe(Schema.withDecodingDefaultKey(Effect.succeed("")));

/** @hime5 cogload.related-skills.lib.suggest.tool-input */
const toolInput = Schema.Record(Schema.String, Schema.Unknown).pipe(
  Schema.withDecodingDefaultKey(Effect.succeed({})),
);

/** @hime5 cogload.related-skills.lib.suggest.related-input-schema */
export const RelatedInputSchema = Schema.Struct({
  hook_event_name: emptyString,
  prompt: emptyString,
  cwd: emptyString,
  session_id: emptyString,
  transcript_path: emptyString,
  tool_input: toolInput,
});

export type RelatedInput = typeof RelatedInputSchema.Type;

const collectVisibleText = (node: DefaultTreeAdapterTypes.ParentNode): readonly string[] => {
  const chunks: string[] = [];
  for (const child of node.childNodes) {
    if (child.nodeName === "#text" && "value" in child) {
      chunks.push(child.value);
    } else if ("tagName" in child && "childNodes" in child && !HARNESS_TAGS.has(child.tagName)) {
      chunks.push(...collectVisibleText(child));
    }
  }
  return chunks;
};

const promptWords = (prompt: string): string => {
  const chunks = collectVisibleText(parseFragment(prompt));
  return pipe(Arr.join(chunks, " "), Str.replaceAll(SPACES, " "), Str.trim);
};

/** @hime5 cogload.related-skills.lib.suggest.query */
export interface Query {
  readonly trigger: Trigger;
  readonly text: string;
}

const promptQuery = (input: Pick<RelatedInput, "prompt">): Option.Option<Query> =>
  pipe(
    Option.liftPredicate(promptWords(input.prompt), Str.isNonEmpty),
    Option.filter((prompt) => !Str.startsWith("/")(prompt)),
    Option.map((prompt): Query => ({ trigger: "prompt", text: Str.takeLeft(prompt, QUERY_CHARS) })),
  );

const toolQuery = (input: Pick<RelatedInput, "tool_input">): Option.Option<Query> =>
  pipe(
    [input.tool_input["file_path"], input.tool_input["notebook_path"], input.tool_input["path"]],
    Arr.filter(Predicate.isString),
    Arr.filter(Str.isNonEmpty),
    Option.liftPredicate(Arr.isReadonlyArrayNonEmpty),
    Option.map((parts): Query => ({ trigger: "tool", text: Arr.join(parts, " ") })),
  );

/** @hime5 cogload.related-skills.lib.suggest.tool-events */
const TOOL_EVENTS = new Set(["PostToolUse", "PreToolUse"]);

export const queryOf = (
  input: Pick<RelatedInput, "hook_event_name" | "prompt" | "tool_input">,
): Option.Option<Query> => {
  if (input.hook_event_name === "UserPromptSubmit") {
    return promptQuery(input);
  }
  if (TOOL_EVENTS.has(input.hook_event_name)) {
    return toolQuery(input);
  }
  return Option.none();
};

/** @hime5 cogload.related-skills.lib.suggest.skills-directory */
const SKILLS_DIRECTORY = "/skills/";

const skillsTail = (file: string): Option.Option<string> =>
  pipe(
    Str.lastIndexOf(SKILLS_DIRECTORY)(file),
    Option.map((start) => Str.slice(start)(file)),
  );

export const isQueriedFile = (query: Query, skill: Pick<Skill, "file">): boolean =>
  query.trigger === "tool" &&
  pipe(
    skillsTail(skill.file),
    Option.exists((tail) => Str.endsWith(tail)(query.text)),
  );

export const firstOfEachName = <Item extends Skill>(
  hits: readonly Hit<Item>[],
): readonly Hit<Item>[] =>
  Arr.dedupeWith(hits, (left, right) => left.item.name === right.item.name);

export const pick = <Item extends Skill>(
  skills: readonly Item[],
  query: Query,
  skip: (skill: Item) => boolean,
): readonly Hit<Item>[] => {
  const policy = POLICIES[query.trigger];
  const hits = pipe(
    rank(skills, query.text),
    Arr.filter((hit) => !skip(hit.item)),
    firstOfEachName,
  );
  const top = pipe(
    Arr.head(hits),
    Option.map((hit) => hit.score),
    Option.getOrElse(() => NONE),
  );
  if (top < policy.minimum) {
    return [];
  }
  return pipe(
    hits,
    Arr.filter((hit) => hit.score >= top * policy.ratio),
    Arr.take(policy.limit),
  );
};

const shorten = (description: string): string => {
  const flat = pipe(description, Str.replaceAll(SPACES, " "), Str.trim);
  if (flat.length <= DESCRIPTION_CHARS) {
    return flat;
  }
  return `${Str.takeLeft(flat, DESCRIPTION_CHARS)}…`;
};

const linesOf = (hits: readonly Hit<Listed>[], described: ReadonlySet<string>): readonly string[] =>
  pipe(
    hits,
    Arr.filter((hit) => !described.has(hit.item.listed)),
    Arr.map((hit) => `- ${hit.item.listed}: ${shorten(hit.item.description)}`),
  );

const blockOf = (
  header: string,
  hits: readonly Hit<Listed>[],
  described: ReadonlySet<string>,
): readonly string[] => {
  if (Arr.isReadonlyArrayEmpty(hits)) {
    return [];
  }
  const names = pipe(
    hits,
    Arr.map((hit) => hit.item.listed),
    Arr.join(", "),
  );
  return [`${header}: ${names}`, ...linesOf(hits, described)];
};

export const contextOf = (hits: readonly Hit<Listed>[], described: ReadonlySet<string>): string => {
  const docs = pipe(
    hits,
    Arr.filter((hit) => Option.isSome(hit.item.owner)),
  );
  const skills = pipe(
    hits,
    Arr.filter((hit) => Option.isNone(hit.item.owner)),
  );
  return Arr.join(
    [
      ...blockOf("cogload（関係しそうなスキル。合えば Skill ツールで読む）", skills, described),
      ...blockOf("cogload（関係しそうな手順と資料。合えば Read で開く）", docs, new Set()),
    ],
    "\n",
  );
};
