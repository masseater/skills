export const AI_RUN = "/ai/run";

export const GATEWAY_HEADER = "cf-aig-gateway-id";

export const REASON = `Workers AI の REST \`${AI_RUN}\` を ${GATEWAY_HEADER} なしで呼ぶと AI Gateway を通らず、支出の上限が掛からない。headers に \`${GATEWAY_HEADER}: default\` と \`cf-aig-metadata\`（呼び出し元の名前）を付けてから実行すること。`;

export interface ToolCall {
  readonly toolName: string;
  readonly toolInput: Readonly<Record<string, unknown>>;
}

const TEXT_FIELDS: Readonly<Record<string, readonly string[]>> = {
  Bash: ["command"],
  Write: ["content"],
  Edit: ["new_string"],
};

const REST_ENDPOINT = /accounts\/[^\s"'`/]+\/ai\/run(?![\w-])/u;

const SHELL_CLIENT = /(?:^|[;&|(`\n])\s*(?:sudo\s+)?(?:curl|wget|http|https|xh)\s/u;

const CODE_CLIENT = /\b(?:fetch|axios(?:\.\w+)?|got|ky)\s*\(|HttpClientRequest\.\w+\(/u;

const NOT_A_CALL_PATH = /\.(?:md|mdx|txt)$|\.(?:test|spec)\.[cm]?[jt]sx?$/u;

const textOf = ({ toolName, toolInput }: ToolCall): string =>
  (TEXT_FIELDS[toolName] ?? [])
    .map((field) => toolInput[field])
    .filter((value): value is string => typeof value === "string")
    .join("\n");

const isSkippedFile = ({ toolInput }: ToolCall): boolean =>
  typeof toolInput["file_path"] === "string" && NOT_A_CALL_PATH.test(toolInput["file_path"]);

const makesRequest = (text: string): boolean => SHELL_CLIENT.test(text) || CODE_CLIENT.test(text);

export function decide(call: ToolCall): { hookSpecificOutput: Record<string, string> } | undefined {
  const text = textOf(call);
  if (
    !REST_ENDPOINT.test(text) ||
    text.includes(GATEWAY_HEADER) ||
    !makesRequest(text) ||
    isSkippedFile(call)
  ) {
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
