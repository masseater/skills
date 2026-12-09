import { Array as Arr, Option, Schema, String as Str, pipe } from "effect";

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

/** @hime5 mstyle-principles.hooks.lib.principle-guard.principle-path */
const PRINCIPLE_PATH =
  /(?:^|[\s/"'=])(?:mstyle-principles(?:\/skills)?\/?(?=$|[\s"';&|)])|skills\/principle-[a-z0-9-]+(?:\/|\b)|PRINCIPLE\.md(?=$|[\s"';&|)]))/u;

/** @hime5 mstyle-principles.hooks.lib.principle-guard.file-tools */
const FILE_TOOLS: ReadonlySet<string> = new Set(["Write", "Edit", "MultiEdit", "NotebookEdit"]);

/** @hime5 mstyle-principles.hooks.lib.principle-guard.github-write */
const GITHUB_WRITE = /^mcp__.*github.*__(?:create_or_update_file|delete_file|push_files)$/u;

/** @hime5 mstyle-principles.hooks.lib.principle-guard.shell-write */
const SHELL_WRITE =
  /(?:^|[\s;&|(`])(?:rm|mv|cp|tee|ln|truncate|dd|install|unlink|python3?|node|perl|ruby|bun|deno)\s|(?:^|[\s;&|(`])sed\s+(?:[^|;&]*\s)?-[a-zA-Z]*i|\bgit\s+(?:mv|rm|checkout|restore|apply|am|cherry-pick|revert|reset|stash)\b|>/u;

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

const isPrinciplePath = (path: string): boolean =>
  Str.isNonEmpty(path) && PRINCIPLE_PATH.test(`/${path}`);

const shellTouches = (command: string): boolean =>
  PRINCIPLE_PATH.test(command) && SHELL_WRITE.test(command);

export const touchesPrinciple = (call: ToolCall): boolean => {
  if (FILE_TOOLS.has(call.toolName)) {
    return isPrinciplePath(pathOf(call));
  }
  if (GITHUB_WRITE.test(call.toolName)) {
    return Arr.some(pushedPathsOf(call), isPrinciplePath);
  }
  return call.toolName === "Bash" && shellTouches(commandOf(call));
};
