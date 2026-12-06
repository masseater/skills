import { Array as Arr, Option, Schema, String as Str, pipe } from "effect";

export const SESSIONS_DIR = "principle-sessions";

export const ENTRY_COMMANDS: readonly string[] = [
  "/do-principle",
  "/mstyle-principles:do-principle",
];

export const TRAILER = "Owner-Said";

const PRINCIPLE_FILE = "PRINCIPLE.md";

export const REASON = `原則（\`principle-\` で始まるスキルと、ディレクトリごとの ${PRINCIPLE_FILE}）は持ち主だけが変える。持ち主が \`/do-principle enable\` で書けるようにしたセッションの外では、追加・編集・削除も、${TRAILER} トレーラー付きのコミットもできない。原則と食い違う事実に気づいたら、lessons プラグインの \`lessons-\` で始まるスキルに記録する。原則プラグインのコードと README、mstyle の playbooks と methods は自由に直してよい。`;

export interface ToolCall {
  readonly toolName: string;
  readonly toolInput: Readonly<Record<string, unknown>>;
}

const PRINCIPLE_PATH =
  /(?:^|[\s/"'=])(?:mstyle-principles(?:\/skills)?\/?(?=$|[\s"';&|)])|skills\/principle-[a-z0-9-]+(?:\/|\b)|PRINCIPLE\.md(?=$|[\s"';&|)]))/u;

const FILE_TOOLS: ReadonlySet<string> = new Set(["Write", "Edit", "MultiEdit", "NotebookEdit"]);

const GITHUB_WRITE = /^mcp__.*github.*__(?:create_or_update_file|delete_file|push_files)$/u;

const SHELL_WRITE =
  /(?:^|[\s;&|(`])(?:rm|mv|cp|tee|ln|truncate|dd|install|unlink|python3?|node|perl|ruby|bun|deno)\s|(?:^|[\s;&|(`])sed\s+(?:[^|;&]*\s)?-[a-zA-Z]*i|\bgit\s+(?:mv|rm|checkout|restore|apply|am|cherry-pick|revert|reset|stash)\b|>/u;

const GIT_COMMIT = /\bgit\s+commit\b/u;

const OWNER_TRAILER = new RegExp(`\\b${TRAILER}\\s*:`, "u");

const isString = Schema.is(Schema.String);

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
  (PRINCIPLE_PATH.test(command) && SHELL_WRITE.test(command)) ||
  (GIT_COMMIT.test(command) && OWNER_TRAILER.test(command));

export const touchesPrinciple = (call: ToolCall): boolean => {
  if (FILE_TOOLS.has(call.toolName)) {
    return isPrinciplePath(pathOf(call));
  }
  if (GITHUB_WRITE.test(call.toolName)) {
    return Arr.some(pushedPathsOf(call), isPrinciplePath);
  }
  return call.toolName === "Bash" && shellTouches(commandOf(call));
};
