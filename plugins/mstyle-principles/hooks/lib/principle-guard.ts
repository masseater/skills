export const CACHE_SEGMENTS: readonly string[] = ["mstyle-principles", "principle-sessions"];

export const ENTRY_COMMANDS: readonly string[] = [
  "/mstyle-principles:do-principle",
  "/do-principle",
];

export const TRAILER = "Owner-Said";

export const REASON = `原則（mstyle-principles プラグインと、その中の \`principle-\` で始まるスキル）は持ち主だけが変える。持ち主が \`/do-principle\` で始めたセッションの外では、追加・編集・削除も、${TRAILER} トレーラー付きのコミットもできない。原則と食い違う事実に気づいたら、lessons プラグインの \`lessons-\` で始まるスキルに記録する。手順や手段の一覧は mstyle の playbooks と methods にあり、自由に直してよい。`;

export type ToolCall = {
  readonly toolName: string;
  readonly toolInput: Readonly<Record<string, unknown>>;
};

const PRINCIPLE_PATH =
  /(?:^|[\s/"'=])(?:mstyle-principles(?:\/|\b)|skills\/principle-[a-z0-9-]+(?:\/|\b))/u;

const FILE_TOOLS = new Set(["Write", "Edit", "MultiEdit", "NotebookEdit"]);

const SHELL_WRITE =
  /(?:^|[\s;&|(`])(?:rm|mv|cp|tee|ln|truncate|dd|install|unlink|python3?|node|perl|ruby|bun|deno)\s|(?:^|[\s;&|(`])sed\s+(?:[^|;&]*\s)?-[a-zA-Z]*i|\bgit\s+(?:mv|rm|checkout|restore|apply|am|cherry-pick|revert|reset|stash)\b|>/u;

const OWNER_TRAILER = new RegExp(`\\b${TRAILER}\\s*:`, "u");

const startsWithEntry = (text: string): boolean =>
  ENTRY_COMMANDS.some((command) => text.startsWith(command));

const OWNER_MESSAGE =
  /<message\b[^>]*\bfrom="human"[^>]*\btrust="principal"[^>]*>([\s\S]*?)<\/message>|<cited\b[^>]*\bauthor="user"[^>]*>([\s\S]*?)<\/cited>/gu;

export function opensPrincipleSession(prompt: string): boolean {
  if (startsWithEntry(prompt.trimStart())) {
    return true;
  }
  return [...prompt.matchAll(OWNER_MESSAGE)].some((match) =>
    startsWithEntry((match[1] ?? match[2] ?? "").trimStart()),
  );
}

const pathOf = ({ toolInput }: ToolCall): string => {
  const path = toolInput["file_path"] ?? toolInput["notebook_path"];
  return typeof path === "string" ? path : "";
};

const commandOf = ({ toolInput }: ToolCall): string => {
  const command = toolInput["command"];
  return typeof command === "string" ? command : "";
};

export function touchesPrinciple(call: ToolCall): boolean {
  if (FILE_TOOLS.has(call.toolName)) {
    return PRINCIPLE_PATH.test(`/${pathOf(call)}`);
  }
  if (call.toolName !== "Bash") {
    return false;
  }
  const command = commandOf(call);
  return (
    (PRINCIPLE_PATH.test(command) && SHELL_WRITE.test(command)) ||
    (/\bgit\s+commit\b/u.test(command) && OWNER_TRAILER.test(command))
  );
}

export function decide(
  call: ToolCall,
  inPrincipleSession: boolean,
): { hookSpecificOutput: Record<string, string> } | undefined {
  if (inPrincipleSession || !touchesPrinciple(call)) {
    return undefined;
  }
  return {
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: "deny",
      permissionDecisionReason: REASON,
    },
  };
}
