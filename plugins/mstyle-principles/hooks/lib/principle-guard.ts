import { posix } from "node:path";

import { Array as Arr, Option, Predicate, Schema, String as Str, pipe } from "effect";
import { parse } from "shell-quote";
import type { ParseEntry } from "shell-quote";

/** @hime5 mstyle-principles.hooks.lib.principle-guard.entry-commands */
export const ENTRY_COMMANDS: readonly string[] = [
  "/do-principle",
  "/mstyle-principles:do-principle",
];

/** @hime5 mstyle-principles.hooks.lib.principle-guard.principle-file */
const PRINCIPLE_FILE = "PRINCIPLE.md";

/** @hime5 mstyle-principles.hooks.lib.principle-guard.reason */
export const REASON = `原則（\`principle-\` で始まるスキルと各ディレクトリの ${PRINCIPLE_FILE}）を変更できるのは、持ち主が \`/do-principle enable\` を実行したセッションに限られる。原則と食い違う事実に気づいたときは原則を書き換えず、lessons プラグインの \`lessons-\` で始まるスキルに記録する。原則プラグインのコードや README、mstyle の usecases と references はそのまま編集してよい。`;

/** @hime5 mstyle-principles.hooks.lib.principle-guard.tool-call */
export interface ToolCall {
  readonly toolName: string;
  readonly toolInput: Readonly<Record<string, unknown>>;
}

/** @hime5 mstyle-principles.hooks.lib.principle-guard.file-tools */
const FILE_TOOLS: ReadonlySet<string> = new Set(["Write", "Edit", "MultiEdit", "NotebookEdit"]);

/** @hime5 mstyle-principles.hooks.lib.principle-guard.github-write-suffixes */
const GITHUB_WRITE_SUFFIXES: readonly string[] = [
  "__create_or_update_file",
  "__delete_file",
  "__push_files",
];

/** @hime5 mstyle-principles.hooks.lib.principle-guard.shell-mutators */
const SHELL_MUTATORS: ReadonlySet<string> = new Set([
  "rm",
  "mv",
  "cp",
  "tee",
  "ln",
  "truncate",
  "dd",
  "install",
  "unlink",
  "python",
  "python3",
  "node",
  "perl",
  "ruby",
  "bun",
  "deno",
]);

/** @hime5 mstyle-principles.hooks.lib.principle-guard.git-mutators */
const GIT_MUTATORS: ReadonlySet<string> = new Set([
  "mv",
  "rm",
  "checkout",
  "restore",
  "apply",
  "am",
  "cherry-pick",
  "revert",
  "reset",
  "stash",
]);

/** @hime5 mstyle-principles.hooks.lib.principle-guard.separators */
const SEPARATORS: ReadonlySet<string> = new Set([";", "&&", "||", "|", "&", "|&", "(", ")", ";;"]);

/** @hime5 mstyle-principles.hooks.lib.principle-guard.redirects */
const REDIRECTS: ReadonlySet<string> = new Set([">", ">>", ">|", "&>", "&>>"]);

const isString = Schema.is(Schema.String);

/** @hime5 mstyle-principles.hooks.lib.principle-guard.pushed-file */
const PushedFile = Schema.Struct({ path: Schema.String });

const decodePushedFiles = Schema.decodeUnknownOption(Schema.Array(PushedFile));

const stringIn =
  (toolInput: ToolCall["toolInput"]) =>
  (key: string): Option.Option<string> =>
    Option.liftPredicate(toolInput[key], isString);

const stringField =
  (keys: readonly string[]) =>
  ({ toolInput }: ToolCall): string =>
    pipe(
      Arr.findFirst(keys, stringIn(toolInput)),
      Option.getOrElse(() => ""),
    );

const pathOf = stringField(["file_path", "notebook_path"]);

const commandOf = stringField(["command"]);

const pushedPathsOf = ({ toolInput }: ToolCall): readonly string[] => [
  ...Option.toArray(stringIn(toolInput)("path")),
  ...pipe(
    decodePushedFiles(toolInput["files"]),
    Option.map(Arr.map((file) => file.path)),
    Option.getOrElse((): readonly string[] => []),
  ),
];

const isGithubWrite = (toolName: string): boolean =>
  Str.startsWith("mcp__")(toolName) &&
  Str.includes("github")(toolName) &&
  Arr.some(GITHUB_WRITE_SUFFIXES, (suffix) => Str.endsWith(suffix)(toolName));

const isPrinciplePath = (path: string): boolean => {
  if (Str.isEmpty(path)) {
    return false;
  }
  const normalized = Str.replaceAll("\\", "/")(path);
  const segments = pipe(normalized, Str.split("/"), Arr.filter(Str.isNonEmpty));
  if (Arr.isReadonlyArrayEmpty(segments)) {
    return false;
  }
  const last = segments[segments.length - 1];
  if (last === PRINCIPLE_FILE) {
    return true;
  }
  if (last === "mstyle-principles") {
    return true;
  }
  if (
    segments.length >= 2 &&
    segments[segments.length - 2] === "mstyle-principles" &&
    last === "skills"
  ) {
    return true;
  }
  for (let index = 0; index + 1 < segments.length; index += 1) {
    if (segments[index] === "skills" && Str.startsWith("principle-")(segments[index + 1] ?? "")) {
      return true;
    }
  }
  return false;
};

const isSedInPlace = (args: readonly string[]): boolean =>
  Arr.some(
    args,
    (arg) => Str.startsWith("-")(arg) && !Str.startsWith("--")(arg) && Str.includes("i")(arg),
  );

const isMutatingCommand = (words: readonly string[]): boolean => {
  const firstIndex = Arr.findFirstIndex(words, (word) => !Str.includes("=")(word));
  if (Option.isNone(firstIndex)) {
    return false;
  }
  const program = posix.basename(words[firstIndex.value] ?? "");
  const args = Arr.drop(words, firstIndex.value + 1);
  if (SHELL_MUTATORS.has(program)) {
    return true;
  }
  if (program === "sed") {
    return isSedInPlace(args);
  }
  if (program === "git") {
    return Option.exists(Arr.head(args), (sub) => GIT_MUTATORS.has(sub));
  }
  return false;
};

const tokenTouchesPrinciple = (token: string): boolean => {
  if (isPrinciplePath(token)) {
    return true;
  }
  const eqIndex = Str.indexOf("=")(token);
  if (Option.isSome(eqIndex)) {
    return isPrinciplePath(Str.slice(eqIndex.value + 1)(token));
  }
  return false;
};

const shellTouches = (command: string): boolean => {
  const entries: readonly ParseEntry[] = parse(command, (key) => `$${key}`);
  let hasMutation = false;
  let touchesPath = false;
  let currentWords: string[] = [];
  const flush = (): void => {
    if (isMutatingCommand(currentWords)) {
      hasMutation = true;
    }
    currentWords = [];
  };
  for (const entry of entries) {
    if (Predicate.isString(entry)) {
      currentWords.push(entry);
      if (tokenTouchesPrinciple(entry)) {
        touchesPath = true;
      }
    } else if ("op" in entry) {
      if (REDIRECTS.has(entry.op)) {
        hasMutation = true;
      }
      if (SEPARATORS.has(entry.op)) {
        flush();
      }
    }
  }
  flush();
  return touchesPath && hasMutation;
};

export const touchesPrinciple = (call: ToolCall): boolean => {
  if (FILE_TOOLS.has(call.toolName)) {
    return isPrinciplePath(pathOf(call));
  }
  if (isGithubWrite(call.toolName)) {
    return Arr.some(pushedPathsOf(call), isPrinciplePath);
  }
  return call.toolName === "Bash" && shellTouches(commandOf(call));
};
