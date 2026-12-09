import {
  Array as Arr,
  Effect,
  FileSystem,
  Option,
  Predicate,
  Schema,
  String as Str,
  pipe,
} from "effect";

/** @hime5 cogload.related-skills.lib.transcript.session-view */
export interface SessionView {
  readonly listed: readonly string[];
  readonly used: ReadonlySet<string>;
  readonly described: ReadonlySet<string>;
}

/** @hime5 cogload.related-skills.lib.transcript.command-name */
const COMMAND_NAME = /<command-name>(?<name>[^<]+)<\/command-name>/gu;
/** @hime5 cogload.related-skills.lib.transcript.described */
const DESCRIBED = /^- (?<name>\S+?)(?: \([^)]*\))?: \S/gmu;
/** @hime5 cogload.related-skills.lib.transcript.leading-slash */
const LEADING_SLASH = /^\//u;
/** @hime5 cogload.related-skills.lib.transcript.mentions */
const MENTIONS = ["skill", "Skill", "command-name"];

const strip = (name: string): string => pipe(name, Str.replace(LEADING_SLASH, ""), Str.trim);

const namedGroups = (text: string, pattern: RegExp): readonly string[] =>
  pipe(
    Arr.fromIterable(Str.matchAll(pattern)(text)),
    Arr.map((found) => Option.fromUndefinedOr(found.groups)),
    Arr.getSomes,
    Arr.map((groups) => Option.fromUndefinedOr(groups["name"])),
    Arr.getSomes,
  );

/** @hime5 cogload.related-skills.lib.transcript.skill-call */
const SkillCall = Schema.Struct({
  type: Schema.Literal("tool_use"),
  name: Schema.Literal("Skill"),
  input: Schema.Struct({ skill: Schema.String }),
});
/** @hime5 cogload.related-skills.lib.transcript.text-block */
const TextBlock = Schema.Struct({ type: Schema.Literal("text"), text: Schema.String });
const decodeCall = Schema.decodeUnknownOption(SkillCall);
const decodeText = Schema.decodeUnknownOption(TextBlock);

const commandsIn = (text: string): readonly string[] =>
  pipe(namedGroups(text, COMMAND_NAME), Arr.map(strip));

const blockUses = (block: unknown): readonly string[] => [
  ...pipe(
    decodeCall(block),
    Option.map((call) => strip(call.input.skill)),
    Option.toArray,
  ),
  ...pipe(
    decodeText(block),
    Option.map((text) => commandsIn(text.text)),
    Option.getOrElse((): readonly string[] => []),
  ),
];

const usedIn = (content: unknown): readonly string[] => {
  if (Predicate.isString(content)) {
    return commandsIn(content);
  }
  if (Arr.isArray(content)) {
    return pipe(content, Arr.flatMap(blockUses));
  }
  return [];
};

/** @hime5 cogload.related-skills.lib.transcript.list-default */
const listDefault = Schema.Array(Schema.Unknown).pipe(
  Schema.withDecodingDefaultKey(Effect.succeed([])),
);
/** @hime5 cogload.related-skills.lib.transcript.unknown-default */
const unknownDefault = Schema.Unknown.pipe(Schema.withDecodingDefaultKey(Effect.succeed("")));

/** @hime5 cogload.related-skills.lib.transcript.no-content */
const noContent = Effect.succeed({ content: "" });
/** @hime5 cogload.related-skills.lib.transcript.line-message */
const LineMessage = Schema.Struct({ content: unknownDefault }).pipe(
  Schema.withDecodingDefaultKey(noContent),
);
/** @hime5 cogload.related-skills.lib.transcript.line */
const Line = Schema.Struct({ attachment: unknownDefault, message: LineMessage }).pipe(
  Schema.fromJsonString,
);
/** @hime5 cogload.related-skills.lib.transcript.listing */
const Listing = Schema.Struct({
  type: Schema.Literal("skill_listing"),
  names: listDefault,
  content: unknownDefault,
});
const decodeLine = Schema.decodeUnknownOption(Line);
const decodeListing = Schema.decodeUnknownOption(Listing);

/** @hime5 cogload.related-skills.lib.transcript.line-view */
interface LineView {
  readonly listed: readonly string[];
  readonly used: readonly string[];
  readonly described: readonly string[];
}

const EMPTY: LineView = { listed: [], used: [], described: [] };

const lineView = (line: typeof Line.Type): LineView => {
  const listing = decodeListing(line.attachment);
  return {
    listed: pipe(
      listing,
      Option.map((found) => pipe(found.names, Arr.filter(Predicate.isString))),
      Option.getOrElse((): readonly string[] => []),
    ),
    described: pipe(
      listing,
      Option.map((found) => found.content),
      Option.filter(Predicate.isString),
      Option.map((content) => namedGroups(content, DESCRIBED)),
      Option.getOrElse((): readonly string[] => []),
    ),
    used: usedIn(line.message.content),
  };
};

const mentionsSkills = (line: string): boolean =>
  pipe(
    MENTIONS,
    Arr.some((mention) => Str.includes(mention)(line)),
  );

export const readSession = (text: string): SessionView => {
  const views = pipe(
    Str.split("\n")(text),
    Arr.filter(mentionsSkills),
    Arr.map((line) => decodeLine(line)),
    Arr.getSomes,
    Arr.map(lineView),
  );
  return {
    listed: pipe(
      views,
      Arr.flatMap((view) => view.listed),
      Arr.dedupe,
    ),
    used: new Set(
      pipe(
        views,
        Arr.flatMap((view) => view.used),
      ),
    ),
    described: new Set(
      pipe(
        views,
        Arr.flatMap((view) => view.described),
      ),
    ),
  };
};

/** @internal */
export const readSessionFile = Effect.fn("readSessionFile")(function* readSessionFile(
  file: string,
) {
  const fs = yield* FileSystem.FileSystem;
  return yield* fs.readFileString(file).pipe(
    Effect.map(readSession),
    Effect.orElseSucceed((): SessionView => ({
      listed: EMPTY.listed,
      used: new Set(),
      described: new Set(),
    })),
  );
});
