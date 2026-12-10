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
import { parseFragment } from "parse5";
import type { DefaultTreeAdapterTypes } from "parse5";

/** @hime5 cogload.related-skills.lib.transcript.session-view */
export interface SessionView {
  readonly listed: readonly string[];
  readonly used: ReadonlySet<string>;
  readonly described: ReadonlySet<string>;
}

/** @hime5 cogload.related-skills.lib.transcript.mentions */
const MENTIONS = ["skill", "Skill", "command-name"];

const strip = (name: string): string => {
  const withoutSlash = Str.startsWith("/")(name) ? Str.slice(1)(name) : name;
  return Str.trim(withoutSlash);
};

const textContentOf = (node: DefaultTreeAdapterTypes.ParentNode): string => {
  let out = "";
  for (const child of node.childNodes) {
    if ("value" in child) {
      out += child.value;
    } else if ("childNodes" in child) {
      out += textContentOf(child);
    }
  }
  return out;
};

const commandsIn = (text: string): readonly string[] => {
  if (!Str.includes("<command-name>")(text)) {
    return [];
  }
  const fragment = parseFragment(text);
  const found: string[] = [];
  const visit = (parent: DefaultTreeAdapterTypes.ParentNode): void => {
    for (const child of parent.childNodes) {
      if ("tagName" in child && "childNodes" in child) {
        if (child.tagName === "command-name") {
          const name = strip(textContentOf(child));
          if (Str.isNonEmpty(name)) {
            found.push(name);
          }
        } else {
          visit(child);
        }
      }
    }
  };
  visit(fragment);
  return found;
};

const describedNamesIn = (content: string): readonly string[] =>
  pipe(
    Str.split("\n")(content),
    Arr.filterMap((line) => {
      if (!Str.startsWith("- ")(line)) {
        return Option.none();
      }
      const rest = Str.slice(2)(line);
      const colon = Str.indexOf(": ")(rest);
      if (Option.isNone(colon)) {
        return Option.none();
      }
      const afterColon = Str.slice(colon.value + 2)(rest);
      if (Str.isEmpty(Str.trim(afterColon))) {
        return Option.none();
      }
      const head = Str.slice(0, colon.value)(rest);
      const paren = Str.indexOf(" (")(head);
      const name = Option.isSome(paren) ? Str.slice(0, paren.value)(head) : head;
      return Option.liftPredicate(
        name,
        (value) => Str.isNonEmpty(value) && !Str.includes(" ")(value),
      );
    }),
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
      Option.map(describedNamesIn),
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
