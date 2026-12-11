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

/** @hime5 mstyle-principles.hooks.lib.owner-switch.off */
const OFF = "disable";
/** @hime5 mstyle-principles.hooks.lib.owner-switch.text */
const TEXT = "text";
/** @hime5 mstyle-principles.hooks.lib.owner-switch.line */
const LINE = "\n";
/** @hime5 mstyle-principles.hooks.lib.owner-switch.space */
const SPACE = " ";

/** @hime5 mstyle-principles.hooks.lib.owner-switch.block */
const Block = Schema.Struct({ type: Schema.String, text: Schema.optional(Schema.String) });

/** @hime5 mstyle-principles.hooks.lib.owner-switch.content */
const Content = Schema.Union([Schema.String, Schema.Array(Block)]);

/** @hime5 mstyle-principles.hooks.lib.owner-switch.prompt-entry */
const PromptEntry = Schema.Struct({
  type: Schema.Literal("user"),
  isMeta: Schema.optional(Schema.Boolean),
  isCompactSummary: Schema.optional(Schema.Boolean),
  message: Schema.Struct({ content: Content }),
});

const decodePrompt = Schema.decodeUnknownOption(Schema.fromJsonString(PromptEntry));

const isElement = (
  node: DefaultTreeAdapterTypes.ChildNode,
): node is DefaultTreeAdapterTypes.Element => "tagName" in node && "childNodes" in node;

const attrEquals = (
  element: DefaultTreeAdapterTypes.Element,
  name: string,
  value: string,
): boolean =>
  pipe(
    element.attrs,
    Arr.some((attr) => attr.name === name && attr.value === value),
  );

const textContentOf = (node: DefaultTreeAdapterTypes.ParentNode): string =>
  Arr.reduce(node.childNodes, "", (acc, child) => {
    if ("value" in child) {
      return acc + child.value;
    }
    if ("childNodes" in child) {
      return acc + textContentOf(child);
    }
    return acc;
  });

const bodiesOf = (prompt: string): readonly string[] => {
  if (!Str.includes("<message")(prompt) && !Str.includes("<cited")(prompt)) {
    return [];
  }
  const fragment = parseFragment(prompt);
  const bodies: string[] = [];
  const visit = (parent: DefaultTreeAdapterTypes.ParentNode): void => {
    for (const child of parent.childNodes) {
      if (isElement(child)) {
        if (
          (child.tagName === "message" &&
            attrEquals(child, "from", "human") &&
            attrEquals(child, "trust", "principal")) ||
          (child.tagName === "cited" && attrEquals(child, "author", "user"))
        ) {
          bodies.push(textContentOf(child));
        } else {
          visit(child);
        }
      }
    }
  };
  visit(fragment);
  return bodies;
};

const argumentsAfter =
  (text: string) =>
  (command: string): Option.Option<string> =>
    pipe(
      Option.some(Str.trimStart(text)),
      Option.filter(Str.startsWith(command)),
      Option.map((typed) => Str.slice(command.length)(typed)),
      Option.filter((rest) => Str.isEmpty(rest) || Str.trimStart(rest) !== rest),
      Option.map(Str.trim),
    );

const typedIn =
  (commands: readonly string[]) =>
  (text: string): Option.Option<string> =>
    Arr.findFirst(commands, argumentsAfter(text));

const ownerBody =
  (commands: readonly string[]) =>
  (prompt: string): Option.Option<string> =>
    pipe(bodiesOf(prompt), Arr.map(typedIn(commands)), Arr.getSomes, Arr.last);

/** @internal */
export const ownerCommand = (prompt: string, commands: readonly string[]): Option.Option<string> =>
  Option.orElse(typedIn(commands)(prompt), () => ownerBody(commands)(prompt));

const turnsOn = (args: string): boolean =>
  !pipe(
    Str.split(args, /\s+/u),
    Arr.head,
    Option.exists((word) => word === OFF),
  );

/** @internal */
export const ownerSwitch = (prompt: string, commands: readonly string[]): Option.Option<boolean> =>
  Option.map(ownerCommand(prompt, commands), turnsOn);

const findElement = (
  parent: DefaultTreeAdapterTypes.ParentNode,
  tagName: string,
): Option.Option<DefaultTreeAdapterTypes.Element> => {
  for (const child of parent.childNodes) {
    if (isElement(child)) {
      if (child.tagName === tagName) {
        return Option.some(child);
      }
      const nested = findElement(child, tagName);
      if (Option.isSome(nested)) {
        return nested;
      }
    }
  }
  return Option.none();
};

const typedSlashCommand = (text: string): string => {
  if (!Str.includes("<command-name>")(text)) {
    return text;
  }
  const fragment = parseFragment(text);
  const name = Option.map(findElement(fragment, "command-name"), textContentOf);
  if (Option.isNone(name)) {
    return text;
  }
  const args = Option.map(findElement(fragment, "command-args"), textContentOf);
  return Arr.join([name.value, ...Option.toArray(args)], SPACE);
};

const isText = (block: typeof Block.Type): boolean => block.type === TEXT;

const textOf = ({ message }: typeof PromptEntry.Type): Option.Option<string> => {
  if (Predicate.isString(message.content)) {
    return Option.some(message.content);
  }
  return pipe(
    Option.liftPredicate(message.content, Arr.every(isText)),
    Option.map(Arr.map((block) => Option.getOrElse(Option.fromUndefinedOr(block.text), () => ""))),
    Option.map(Arr.join(LINE)),
  );
};

const isPrompt = (entry: typeof PromptEntry.Type): boolean =>
  entry.isMeta !== true && entry.isCompactSummary !== true;

const promptOf = (line: string): Option.Option<string> =>
  pipe(
    decodePrompt(line),
    Option.filter(isPrompt),
    Option.flatMap(textOf),
    Option.map(typedSlashCommand),
  );

const mentionsAny =
  (commands: readonly string[]) =>
  (line: string): boolean =>
    pipe(
      commands,
      Arr.some((command) => Str.includes(command)(line)),
    );

const switchOf =
  (commands: readonly string[]) =>
  (line: string): Option.Option<boolean> =>
    Option.flatMap(promptOf(line), (prompt) => ownerSwitch(prompt, commands));

/** @internal */
export const switchedOnIn = (transcript: string, commands: readonly string[]): boolean =>
  pipe(
    Str.split(transcript, LINE),
    Arr.filter(mentionsAny(commands)),
    Arr.map(switchOf(commands)),
    Arr.getSomes,
    Arr.last,
    Option.getOrElse(() => false),
  );

/** @internal */
export const transcriptSwitchedOn = Effect.fn("transcriptSwitchedOn")(
  function* transcriptSwitchedOn(transcriptPath: string, commands: readonly string[]) {
    const fs = yield* FileSystem.FileSystem;
    const transcript = yield* fs
      .readFileString(transcriptPath)
      .pipe(Effect.orElseSucceed(() => ""));
    return switchedOnIn(transcript, commands);
  },
);
