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

/** @hime5 mstyle-principles.hooks.lib.owner-switch.off */
const OFF = "disable";
/** @hime5 mstyle-principles.hooks.lib.owner-switch.text */
const TEXT = "text";
/** @hime5 mstyle-principles.hooks.lib.owner-switch.line */
const LINE = "\n";
/** @hime5 mstyle-principles.hooks.lib.owner-switch.space */
const SPACE = " ";

/** @hime5 mstyle-principles.hooks.lib.owner-switch.owner-bodies */
const OWNER_BODIES: readonly RegExp[] = [
  /<message\b[^>]*\bfrom="human"[^>]*\btrust="principal"[^>]*>(?<body>[\s\S]*?)<\/message>/gu,
  /<cited\b[^>]*\bauthor="user"[^>]*>(?<body>[\s\S]*?)<\/cited>/gu,
];

/** @hime5 mstyle-principles.hooks.lib.owner-switch.slash-command */
const SLASH_COMMAND =
  /<command-name>(?<name>[^<]*)<\/command-name>(?:\s*<command-args>(?<args>[^<]*)<\/command-args>)?/u;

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

const groupOf =
  (name: string) =>
  (found: RegExpMatchArray): Option.Option<string> =>
    pipe(
      Option.fromUndefinedOr(found.groups),
      Option.flatMap((groups) => Option.fromUndefinedOr(groups[name])),
    );

const matchesOf =
  (text: string) =>
  (pattern: RegExp): readonly RegExpMatchArray[] =>
    Arr.fromIterable(Str.matchAll(pattern)(text));

const bodiesOf = (prompt: string): readonly string[] =>
  pipe(OWNER_BODIES, Arr.flatMap(matchesOf(prompt)), Arr.map(groupOf("body")), Arr.getSomes);

const argumentsAfter =
  (text: string) =>
  (command: string): Option.Option<string> =>
    pipe(
      Option.some(Str.trimStart(text)),
      Option.filter(Str.startsWith(command)),
      Option.map((typed) => Str.slice(command.length)(typed)),
      Option.filter((rest) => Str.isEmpty(rest) || /^\s/u.test(rest)),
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

const commandLineOf = (found: RegExpMatchArray): Option.Option<string> =>
  Option.map(groupOf("name")(found), (name) =>
    Arr.join([name, ...Option.toArray(groupOf("args")(found))], SPACE),
  );

const typedSlashCommand = (text: string): string =>
  pipe(
    Option.fromNullishOr(SLASH_COMMAND.exec(text)),
    Option.flatMap(commandLineOf),
    Option.getOrElse(() => text),
  );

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
