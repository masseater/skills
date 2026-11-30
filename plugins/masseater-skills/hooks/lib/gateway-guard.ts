export const AI_RUN = "/ai/run";

export const GATEWAY_HEADER = "cf-aig-gateway-id";

export const REASON = `Workers AI の REST \`${AI_RUN}\` を ${GATEWAY_HEADER} なしで呼ぶと AI Gateway を通らず、支出の上限が掛からない。headers に \`${GATEWAY_HEADER}: default\` と \`cf-aig-metadata\`（呼び出し元の名前）を付けてから実行すること。`;

export type ToolCall = {
  readonly toolName: string;
  readonly toolInput: Readonly<Record<string, unknown>>;
};

const TEXT_FIELDS: Readonly<Record<string, readonly string[]>> = {
  Bash: ["command"],
  Write: ["content"],
  Edit: ["new_string"],
};

const textOf = ({ toolName, toolInput }: ToolCall): string =>
  (TEXT_FIELDS[toolName] ?? [])
    .map((field) => toolInput[field])
    .filter((value): value is string => typeof value === "string")
    .join("\n");

export function decide(call: ToolCall): { hookSpecificOutput: Record<string, string> } | undefined {
  const text = textOf(call);
  if (!text.includes(AI_RUN) || text.includes(GATEWAY_HEADER)) return undefined;
  return {
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: "deny",
      permissionDecisionReason: REASON,
    },
  };
}
