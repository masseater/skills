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

/** @hime5 mstyle-principles.hooks.lib.principle-guard.one */
const ONE = 1;
/** @hime5 mstyle-principles.hooks.lib.principle-guard.two */
const TWO = 2;

const basenameOf = (value: string): string =>
  Option.getOrElse(Arr.last(Str.split("/")(value)), () => value);

const isGithubWrite = (toolName: string): boolean =>
  Str.startsWith("mcp__")(toolName) &&
  Str.includes("github")(toolName) &&
  pipe(
    GITHUB_WRITE_SUFFIXES,
    Arr.some((suffix) => Str.endsWith(suffix)(toolName)),
  );

const hasPrincipleSkillSegment = (segments: readonly string[]): boolean =>
  pipe(
    segments,
    Arr.some((segment, index) => {
      const next = segments.at(index + ONE) ?? "";
      return segment === "skills" && Str.startsWith("principle-")(next);
    }),
  );

const isPrinciplePath = (path: string): boolean => {
  if (Str.isEmpty(path)) {
    return false;
  }
  const normalized = Str.replaceAll("\\", "/")(path);
  const segments = pipe(normalized, Str.split("/"), Arr.filter(Str.isNonEmpty));
  const last = segments.at(-ONE);
  if (last === PRINCIPLE_FILE || last === "mstyle-principles") {
    return true;
  }
  if (segments.length >= TWO && segments.at(-TWO) === "mstyle-principles" && last === "skills") {
    return true;
  }
  return hasPrincipleSkillSegment(segments);
};

const isSedInPlace = (args: readonly string[]): boolean =>
  pipe(
    args,
    Arr.some(
      (arg) => Str.startsWith("-")(arg) && !Str.startsWith("--")(arg) && Str.includes("i")(arg),
    ),
  );

const matchesMutator = (program: string, args: readonly string[]): boolean => {
  if (SHELL_MUTATORS.has(program)) {
    return true;
  }
  if (program === "sed") {
    return isSedInPlace(args);
  }
  return program === "git" && Option.exists(Arr.head(args), (sub) => GIT_MUTATORS.has(sub));
};

const isMutatingCommand = (words: readonly string[]): boolean =>
  Option.exists(
    Arr.findFirstIndex(words, (word) => !Str.includes("=")(word)),
    (firstIndex) =>
      matchesMutator(basenameOf(words.at(firstIndex) ?? ""), Arr.drop(words, firstIndex + ONE)),
  );

const tokenTouchesPrinciple = (token: string): boolean => {
  if (isPrinciplePath(token)) {
    return true;
  }
  const eqIndex = Str.indexOf("=")(token);
  if (Option.isSome(eqIndex)) {
    return isPrinciplePath(Str.slice(eqIndex.value + ONE)(token));
  }
  return false;
};

/** @hime5 mstyle-principles.hooks.lib.principle-guard.shell-scan */
interface ShellScan {
  readonly hasMutation: boolean;
  readonly touchesPath: boolean;
  readonly currentWords: readonly string[];
}

const flushScan = (scan: ShellScan): ShellScan => ({
  hasMutation: scan.hasMutation || isMutatingCommand(scan.currentWords),
  touchesPath: scan.touchesPath,
  currentWords: [],
});

const applyShellEntry = (scan: ShellScan, entry: ParseEntry): ShellScan => {
  if (Predicate.isString(entry)) {
    return {
      hasMutation: scan.hasMutation,
      touchesPath: scan.touchesPath || tokenTouchesPrinciple(entry),
      currentWords: Arr.append(scan.currentWords, entry),
    };
  }
  if ("op" in entry) {
    const mutated: ShellScan = {
      ...scan,
      hasMutation: scan.hasMutation || REDIRECTS.has(entry.op),
    };
    if (SEPARATORS.has(entry.op)) {
      return flushScan(mutated);
    }
    return mutated;
  }
  return scan;
};

const shellTouches = (command: string): boolean => {
  const entries: readonly ParseEntry[] = parse(command, (key) => `$${key}`);
  const initial: ShellScan = { hasMutation: false, touchesPath: false, currentWords: [] };
  const finalScan = flushScan(Arr.reduce(entries, initial, applyShellEntry));
  return finalScan.touchesPath && finalScan.hasMutation;
};

export const touchesPrinciple = (call: ToolCall): boolean => {
  if (FILE_TOOLS.has(call.toolName)) {
    return isPrinciplePath(pathOf(call));
  }
  if (isGithubWrite(call.toolName)) {
    return pipe(pushedPathsOf(call), Arr.some(isPrinciplePath));
  }
  return call.toolName === "Bash" && shellTouches(commandOf(call));
};
