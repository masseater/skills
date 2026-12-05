import { Array as Arr, Effect, Option, Predicate, Schema, String as Str, pipe } from "effect";

import { rank } from "./bm25.ts";
import type { Hit } from "./bm25.ts";
import type { Listed, Skill } from "./catalog.ts";

export type Trigger = "prompt" | "tool";

export interface Policy {
  readonly limit: number;
  readonly minimum: number;
  readonly ratio: number;
}

export const POLICIES: Readonly<Record<Trigger, Policy>> = {
  prompt: { limit: 8, minimum: 12, ratio: 0.3 },
  tool: { limit: 5, minimum: 23, ratio: 0.4 },
};

const DESCRIPTION_CHARS = 120;
const QUERY_CHARS = 4000;
const NONE = 0;

const HARNESS_BLOCKS =
  /<(?<tag>system-reminder|system-note|task-notification|local-command-stdout)\b[\s\S]*?<\/\k<tag>>|<!--[\s\S]*?-->/gu;
const TAG = /<[^>]+>/gu;
const SPACES = /\s+/gu;

const emptyString = Schema.String.pipe(Schema.withDecodingDefaultKey(Effect.succeed("")));

const toolInput = Schema.Record(Schema.String, Schema.Unknown).pipe(
  Schema.withDecodingDefaultKey(Effect.succeed({})),
);

export const RelatedInputSchema = Schema.Struct({
  hook_event_name: emptyString,
  prompt: emptyString,
  cwd: emptyString,
  session_id: emptyString,
  transcript_path: emptyString,
  tool_input: toolInput,
});

export type RelatedInput = typeof RelatedInputSchema.Type;

const promptWords = (prompt: string): string =>
  pipe(
    prompt,
    Str.replaceAll(HARNESS_BLOCKS, " "),
    Str.replaceAll(TAG, " "),
    Str.replaceAll(SPACES, " "),
    Str.trim,
  );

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
