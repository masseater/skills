import { Array as Arr, Boolean as Bool, Option, String as Str, pipe } from "effect";

const PRINCIPLE_FILE = "PRINCIPLE.md";
const ROOT_MARKER = ".git";
const SEPARATOR = "/";
const LIST_SEPARATOR = "、";
const LAST = 1;

export const SESSIONS_DIR = "principle-sessions";

export const ENTRY_COMMANDS: readonly string[] = [
  "/do-principle",
  "/mstyle-principles:do-principle",
];

export const DENY_REASON = `原則（${PRINCIPLE_FILE}）は持ち主だけが変える。持ち主が /do-principle enable で書けるようにしたセッションの外では、追加・編集・削除できない。原則と食い違う事実に気づいたら、lessons プラグインに記録する。`;

const FILE_TOOLS: readonly string[] = ["Write", "Edit", "MultiEdit", "NotebookEdit"];

const PRINCIPLE_IN_COMMAND = /(?:^|[\s/"'=])PRINCIPLE\.md\b/u;

const SHELL_WRITE =
  /(?:^|[\s;&|(`])(?:rm|mv|cp|tee|ln|truncate|dd|install|unlink|python3?|node|perl|ruby|bun|deno)\s|(?:^|[\s;&|(`])sed\s+(?:[^|;&]*\s)?-[a-zA-Z]*i|\bgit\s+(?:mv|rm|checkout|restore|apply|am|cherry-pick|revert|reset|stash)\b|>/u;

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
