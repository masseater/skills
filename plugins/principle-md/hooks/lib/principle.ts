import {
  Array as Arr,
  Boolean as Bool,
  Option,
  Predicate,
  Schema,
  String as Str,
  pipe,
} from "effect";

const PRINCIPLE_FILE = "PRINCIPLE.md";
const ROOT_MARKER = ".git";
const SEPARATOR = "/";
const LINE_BREAK = "\n";
const LIST_SEPARATOR = "、";
const LAST = 1;

const ENTRY_COMMANDS: readonly string[] = ["/do-principle", "/mstyle-principles:do-principle"];

export const DENY_REASON = `原則（${PRINCIPLE_FILE}）は持ち主だけが変える。持ち主が /do-principle で始めたセッションの外では、追加・編集・削除できない。原則と食い違う事実に気づいたら、lessons プラグインに記録する。`;

const FILE_TOOLS: readonly string[] = ["Write", "Edit", "MultiEdit", "NotebookEdit"];

const PRINCIPLE_IN_COMMAND = /(?:^|[\s/"'=])PRINCIPLE\.md\b/u;

const SHELL_WRITE =
  /(?:^|[\s;&|(`])(?:rm|mv|cp|tee|ln|truncate|dd|install|unlink|python3?|node|perl|ruby|bun|deno)\s|(?:^|[\s;&|(`])sed\s+(?:[^|;&]*\s)?-[a-zA-Z]*i|\bgit\s+(?:mv|rm|checkout|restore|apply|am|cherry-pick|revert|reset|stash)\b|>/u;

const BODY_PATTERNS: readonly RegExp[] = [
  /<message\b[^>]*\bfrom="human"[^>]*\btrust="principal"[^>]*>(?<body>[\s\S]*?)<\/message>/gu,
  /<cited\b[^>]*\bauthor="user"[^>]*>(?<body>[\s\S]*?)<\/cited>/gu,
  /<command-name>(?<body>[^<]*)<\/command-name>/gu,
];

export interface ToolCall {
  readonly toolName: string;
  readonly filePath: string;
  readonly command: string;
}

export interface Directory {
  readonly path: string;
  readonly principle: boolean;
  readonly root: boolean;
}

const TextBlock = Schema.Struct({ type: Schema.Literal("text"), text: Schema.String });

const Content = Schema.Union([Schema.String, Schema.Array(Schema.Unknown)]);

type ContentType = typeof Content.Type;

const UserEntry = Schema.fromJsonString(
  Schema.Struct({
    type: Schema.Literal("user"),
    message: Schema.Struct({ content: Content }),
  }),
);

const decodeEntry = Schema.decodeUnknownOption(UserEntry);
const decodeTextBlock = Schema.decodeUnknownOption(TextBlock);

const segmentsOf = (filePath: string): readonly string[] => Str.split(filePath, SEPARATOR);

const baseName = (filePath: string): string =>
  pipe(
    segmentsOf(filePath),
    Arr.last,
    Option.getOrElse(() => ""),
  );

const parentOf = (filePath: string): string =>
  pipe(
    segmentsOf(filePath),
    Arr.dropRight(LAST),
    Arr.join(SEPARATOR),
    Option.liftPredicate(Str.isNonEmpty),
    Option.getOrElse(() => SEPARATOR),
  );

const joined = (directory: string, name: string): string =>
  pipe(
    directory,
    Str.endsWith(SEPARATOR),
    Bool.match({
      onTrue: () => `${directory}${name}`,
      onFalse: () => `${directory}${SEPARATOR}${name}`,
    }),
  );

const writesPrincipleInShell = (call: ToolCall): boolean =>
  call.toolName === "Bash" &&
  PRINCIPLE_IN_COMMAND.test(call.command) &&
  SHELL_WRITE.test(call.command);

export const touchesPrinciple = (call: ToolCall): boolean =>
  pipe(
    Arr.contains(FILE_TOOLS, call.toolName),
    Bool.match({
      onTrue: () => baseName(call.filePath) === PRINCIPLE_FILE,
      onFalse: () => writesPrincipleInShell(call),
    }),
  );

const startsWithEntry = (text: string): boolean =>
  pipe(
    ENTRY_COMMANDS,
    Arr.some((command) => pipe(text, Str.trimStart, Str.startsWith(command))),
  );

const blocksOf = (content: readonly unknown[]): readonly string[] =>
  pipe(
    content,
    Arr.map((block) => decodeTextBlock(block)),
    Arr.getSomes,
    Arr.map((block) => block.text),
  );

const textsOf = (content: ContentType): readonly string[] =>
  pipe(
    Option.liftPredicate(content, Predicate.isString),
    Option.match({
      onSome: (text): readonly string[] => [text],
      onNone: () =>
        pipe(
          Option.liftPredicate(
            content,
            (value): value is readonly unknown[] => !Predicate.isString(value),
          ),
          Option.map(blocksOf),
          Option.getOrElse((): readonly string[] => []),
        ),
    }),
  );

const promptsOf = (line: string): readonly string[] =>
  pipe(
    decodeEntry(line),
    Option.map((entry) => textsOf(entry.message.content)),
    Option.getOrElse((): readonly string[] => []),
  );

const bodiesOf = (prompt: string): readonly string[] =>
  pipe(
    BODY_PATTERNS,
    Arr.flatMap((pattern) => Arr.fromIterable(pipe(prompt, Str.matchAll(pattern)))),
    Arr.map((found) =>
      pipe(
        Option.fromUndefinedOr(found.groups),
        Option.flatMap((groups) => Option.fromUndefinedOr(groups["body"])),
      ),
    ),
    Arr.getSomes,
  );

const opensSession = (prompt: string): boolean =>
  startsWithEntry(prompt) || pipe(bodiesOf(prompt), Arr.some(startsWithEntry));

export const inPrincipleSession = (transcript: string): boolean =>
  pipe(Str.split(transcript, LINE_BREAK), Arr.flatMap(promptsOf), Arr.some(opensSession));

const ancestorsFrom = (directory: string): readonly string[] => [
  directory,
  ...pipe(
    Option.liftPredicate(parentOf(directory), (parent) => parent !== directory),
    Option.map(ancestorsFrom),
    Option.getOrElse((): readonly string[] => []),
  ),
];

export const directoriesOf = (filePath: string): readonly string[] =>
  pipe(
    Option.liftPredicate(filePath, Str.startsWith(SEPARATOR)),
    Option.map((absolute) => ancestorsFrom(parentOf(absolute))),
    Option.getOrElse((): readonly string[] => []),
  );

export const principleIn = (directory: string): string => joined(directory, PRINCIPLE_FILE);

export const rootMarkerIn = (directory: string): string => joined(directory, ROOT_MARKER);

const upToRoot = (directories: readonly Directory[]): readonly Directory[] =>
  pipe(
    Arr.findFirstIndex(directories, (directory) => directory.root),
    Option.map((index) => Arr.take(directories, index + LAST)),
    Option.getOrElse(() => directories),
  );

export const principlesOf = (
  filePath: string,
  directories: readonly Directory[],
): readonly string[] =>
  pipe(
    upToRoot(directories),
    Arr.filter((directory) => directory.principle),
    Arr.map((directory) => principleIn(directory.path)),
    Arr.filter((principle) => principle !== filePath),
  );

export const instruction = (principles: readonly string[]): string =>
  `このファイルに効く原則が ${Arr.join(principles, LIST_SEPARATOR)} にある。読み進めたり変えたりする前に、Read で読む。`;
