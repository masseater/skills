import { Array as Arr, Option, Predicate, Record as Rec, String as Str, pipe } from "effect";

export const CACHE_SEGMENTS: readonly string[] = ["mstyle-principles", "principle-sessions"];

export const ENTRY_COMMANDS: readonly string[] = [
  "/mstyle-principles:do-principle",
  "/do-principle",
];

export const TRAILER = "Owner-Said";

export const REASON = `原則の本文（\`principle-\` で始まるスキル）は持ち主だけが変える。持ち主が \`/do-principle\` で始めたセッションの外では、追加・編集・削除も、${TRAILER} トレーラー付きのコミットもできない。原則と食い違う事実に気づいたら、lessons プラグインの \`lessons-\` で始まるスキルに記録する。原則プラグインのコードや、手順・手段の一覧（mstyle の playbooks と methods）は自由に直してよい。`;

export interface ToolCall {
  readonly toolName: string;
  readonly toolInput: Readonly<Record<string, unknown>>;
}

const PRINCIPLE_PATH = /(?:^|[\s/"'=])skills\/principle-[a-z0-9-]+(?:\/|\b)/u;

const FILE_TOOLS = new Set(["Write", "Edit", "MultiEdit", "NotebookEdit"]);

const SHELL_WRITE =
  /(?:^|[\s;&|(`])(?:rm|mv|cp|tee|ln|truncate|dd|install|unlink|python3?|node|perl|ruby|bun|deno)\s|(?:^|[\s;&|(`])sed\s+(?:[^|;&]*\s)?-[a-zA-Z]*i|\bgit\s+(?:mv|rm|checkout|restore|apply|am|cherry-pick|revert|reset|stash)\b|>/u;

const GIT_COMMIT = /\bgit\s+commit\b/u;

const OWNER_TRAILER = new RegExp(`\\b${TRAILER}\\s*:`, "u");

const OWNER_MESSAGE =
  /<message\b[^>]*\bfrom="human"[^>]*\btrust="principal"[^>]*>(?<message>[\s\S]*?)<\/message>|<cited\b[^>]*\bauthor="user"[^>]*>(?<cited>[\s\S]*?)<\/cited>/gu;

const startsWithEntry = (text: string): boolean =>
  pipe(
    ENTRY_COMMANDS,
    Arr.some((command) => Str.startsWith(command)(Str.trimStart(text))),
  );

const ownerText = (match: RegExpMatchArray): string =>
  pipe(
    Option.fromUndefinedOr(match.groups),
    Option.flatMap((groups) =>
      Option.orElse(Option.fromUndefinedOr(groups["message"]), () =>
        Option.fromUndefinedOr(groups["cited"]),
      ),
    ),
    Option.getOrElse(() => ""),
  );

export const opensPrincipleSession = (prompt: string): boolean =>
  startsWithEntry(prompt) ||
  pipe(
    Arr.fromIterable(Str.matchAll(OWNER_MESSAGE)(prompt)),
    Arr.map(ownerText),
    Arr.some(startsWithEntry),
  );

const textField = (call: ToolCall, key: string): Option.Option<string> =>
  pipe(Rec.get(call.toolInput, key), Option.filter(Predicate.isString));

const pathOf = (call: ToolCall): string =>
  pipe(
    textField(call, "file_path"),
    Option.orElse(() => textField(call, "notebook_path")),
    Option.getOrElse(() => ""),
  );

const commandOf = (call: ToolCall): string =>
  Option.getOrElse(textField(call, "command"), () => "");

const shellTouches = (command: string): boolean =>
  (PRINCIPLE_PATH.test(command) && SHELL_WRITE.test(command)) ||
  (GIT_COMMIT.test(command) && OWNER_TRAILER.test(command));

export const touchesPrinciple = (call: ToolCall): boolean =>
  (FILE_TOOLS.has(call.toolName) && PRINCIPLE_PATH.test(`/${pathOf(call)}`)) ||
  (call.toolName === "Bash" && shellTouches(commandOf(call)));

export interface Denial {
  readonly hookSpecificOutput: {
    readonly hookEventName: "PreToolUse";
    readonly permissionDecision: "deny";
    readonly permissionDecisionReason: string;
  };
}

export const decide = (call: ToolCall, inPrincipleSession: boolean): Option.Option<Denial> =>
  Option.liftPredicate(
    {
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason: REASON,
      },
    } satisfies Denial,
    () => !inPrincipleSession && touchesPrinciple(call),
  );
