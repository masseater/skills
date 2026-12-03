import { Array as Arr, Option, Schema, String as Str, pipe } from "effect";

export const ENTRY_COMMANDS: readonly string[] = [
  "/mstyle-principles:do-principle",
  "/do-principle",
];

export const TRAILER = "Owner-Said";

export const REASON = `原則の本文（\`principle-\` で始まるスキル）は持ち主だけが変える。持ち主が \`/do-principle\` で始めたセッションの外では、追加・編集・削除も、${TRAILER} トレーラー付きのコミットもできない。原則と食い違う事実に気づいたら、lessons プラグインの \`lessons-\` で始まるスキルに記録する。原則プラグインのコードと README、mstyle の playbooks と methods は自由に直してよい。`;

export interface ToolCall {
  readonly toolName: string;
  readonly toolInput: Readonly<Record<string, unknown>>;
}

export const PreToolUseOutput = Schema.Struct({
  hookSpecificOutput: Schema.Struct({
    hookEventName: Schema.Literal("PreToolUse"),
    permissionDecision: Schema.Literal("deny"),
    permissionDecisionReason: Schema.String,
  }),
});

export type HookOutput = typeof PreToolUseOutput.Type;

const PRINCIPLE_PATH =
  /(?:^|[\s/"'=])(?:mstyle-principles(?:\/skills)?\/?(?=$|[\s"';&|)])|skills\/principle-[a-z0-9-]+(?:\/|\b))/u;

const FILE_TOOLS: ReadonlySet<string> = new Set(["Write", "Edit", "MultiEdit", "NotebookEdit"]);

const SHELL_WRITE =
  /(?:^|[\s;&|(`])(?:rm|mv|cp|tee|ln|truncate|dd|install|unlink|python3?|node|perl|ruby|bun|deno)\s|(?:^|[\s;&|(`])sed\s+(?:[^|;&]*\s)?-[a-zA-Z]*i|\bgit\s+(?:mv|rm|checkout|restore|apply|am|cherry-pick|revert|reset|stash)\b|>/u;

const GIT_COMMIT = /\bgit\s+commit\b/u;

const OWNER_TRAILER = new RegExp(`\\b${TRAILER}\\s*:`, "u");

const OWNER_MESSAGE =
  /<message\b[^>]*\bfrom="human"[^>]*\btrust="principal"[^>]*>(?<message>[\s\S]*?)<\/message>|<cited\b[^>]*\bauthor="user"[^>]*>(?<cited>[\s\S]*?)<\/cited>/gu;

const COMMAND_NAME =
  /^\s*<command-message>[^<]*<\/command-message>\s*<command-name>(?<name>[^<]*)<\/command-name>/u;

const startsWithEntry = (text: string): boolean =>
  pipe(
    ENTRY_COMMANDS,
    Arr.some((command) => Str.startsWith(command)(Str.trimStart(text))),
  );

const ownerMessages = (prompt: string): readonly string[] =>
  pipe(
    Arr.fromIterable(Str.matchAll(OWNER_MESSAGE)(prompt)),
    Arr.flatMap((found) =>
      pipe(
        Option.fromUndefinedOr(found.groups),
        Option.flatMap((groups) =>
          Option.orElse(Option.fromUndefinedOr(groups["message"]), () =>
            Option.fromUndefinedOr(groups["cited"]),
          ),
        ),
        Option.toArray,
      ),
    ),
  );

const commandName = (prompt: string): string =>
  pipe(
    Option.fromNullishOr(COMMAND_NAME.exec(prompt)),
    Option.flatMap((found) => Option.fromUndefinedOr(found.groups)),
    Option.flatMap((groups) => Option.fromUndefinedOr(groups["name"])),
    Option.getOrElse(() => prompt),
  );

export const opensPrincipleSession = (prompt: string): boolean =>
  startsWithEntry(commandName(prompt)) || Arr.some(ownerMessages(prompt), startsWithEntry);

const HUMAN = "human";

const HumanOrigin = Schema.Struct({ kind: Schema.Literal(HUMAN) });

const TranscriptEntry = Schema.Struct({
  type: Schema.Literal("user"),
  isMeta: Schema.optionalKey(Schema.Literal(false)),
  origin: Schema.optionalKey(HumanOrigin),
  message: Schema.Struct({ content: Schema.String }),
});

const decodeEntry = Schema.decodeUnknownOption(Schema.fromJsonString(TranscriptEntry));

const lineOpens = (line: string): boolean =>
  Str.includes("do-principle")(line) &&
  Option.exists(decodeEntry(line), (entry) => opensPrincipleSession(entry.message.content));

export const transcriptOpensSession = (transcript: string): boolean =>
  pipe(transcript, Str.split("\n"), Arr.some(lineOpens));

const isString = Schema.is(Schema.String);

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

const shellTouches = (command: string): boolean =>
  (PRINCIPLE_PATH.test(command) && SHELL_WRITE.test(command)) ||
  (GIT_COMMIT.test(command) && OWNER_TRAILER.test(command));

export const touchesPrinciple = (call: ToolCall): boolean => {
  if (FILE_TOOLS.has(call.toolName)) {
    return PRINCIPLE_PATH.test(`/${pathOf(call)}`);
  }
  return call.toolName === "Bash" && shellTouches(commandOf(call));
};

export const denial: HookOutput = {
  hookSpecificOutput: {
    hookEventName: "PreToolUse",
    permissionDecision: "deny",
    permissionDecisionReason: REASON,
  },
};

export const decide = (call: ToolCall, inPrincipleSession: boolean): Option.Option<HookOutput> =>
  Option.liftPredicate(denial, () => !inPrincipleSession && touchesPrinciple(call));
