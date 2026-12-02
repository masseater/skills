import path from "node:path";

export const PRINCIPLE_FILE = "PRINCIPLE.md";

const ENTRY_COMMANDS: readonly string[] = ["/do-principle", "/mstyle-principles:do-principle"];

export const DENY_REASON = `原則（${PRINCIPLE_FILE}）は持ち主だけが変える。持ち主が /do-principle で始めたセッションの外では、追加・編集・削除できない。原則と食い違う事実に気づいたら、lessons プラグインに記録する。`;

const FILE_TOOLS = new Set(["Write", "Edit", "MultiEdit", "NotebookEdit"]);

const PRINCIPLE_IN_COMMAND = /(?:^|[\s/"'=])PRINCIPLE\.md\b/u;

const SHELL_WRITE =
  /(?:^|[\s;&|(`])(?:rm|mv|cp|tee|ln|truncate|dd|install|unlink|python3?|node|perl|ruby|bun|deno)\s|(?:^|[\s;&|(`])sed\s+(?:[^|;&]*\s)?-[a-zA-Z]*i|\bgit\s+(?:mv|rm|checkout|restore|apply|am|cherry-pick|revert|reset|stash)\b|>/u;

const BODY_PATTERNS: readonly RegExp[] = [
  /<message\b[^>]*\bfrom="human"[^>]*\btrust="principal"[^>]*>(?<body>[\s\S]*?)<\/message>/gu,
  /<cited\b[^>]*\bauthor="user"[^>]*>(?<body>[\s\S]*?)<\/cited>/gu,
  /<command-name>(?<body>[^<]*)<\/command-name>/gu,
];

export type ToolCall = {
  readonly toolName: string;
  readonly filePath: string;
  readonly command: string;
};

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isPrinciplePath = (filePath: string): boolean => path.basename(filePath) === PRINCIPLE_FILE;

export function touchesPrinciple(call: ToolCall): boolean {
  if (FILE_TOOLS.has(call.toolName)) {
    return isPrinciplePath(call.filePath);
  }
  return (
    call.toolName === "Bash" &&
    PRINCIPLE_IN_COMMAND.test(call.command) &&
    SHELL_WRITE.test(call.command)
  );
}

const startsWithEntry = (text: string): boolean =>
  ENTRY_COMMANDS.some((command) => text.trimStart().startsWith(command));

const parse = (line: string): unknown => {
  try {
    return JSON.parse(line);
  } catch {
    return undefined;
  }
};

const promptsOf = (line: string): readonly string[] => {
  const entry = parse(line);
  if (!isObject(entry) || entry["type"] !== "user" || !isObject(entry["message"])) {
    return [];
  }
  const content = entry["message"]["content"];
  if (typeof content === "string") {
    return [content];
  }
  if (!Array.isArray(content)) {
    return [];
  }
  return content.flatMap((block: unknown) =>
    isObject(block) && block["type"] === "text" && typeof block["text"] === "string"
      ? [block["text"]]
      : [],
  );
};

const opensSession = (prompt: string): boolean =>
  startsWithEntry(prompt) ||
  BODY_PATTERNS.some((pattern) =>
    [...prompt.matchAll(pattern)].some((match) => startsWithEntry(match.groups?.["body"] ?? "")),
  );

export function inPrincipleSession(transcript: string): boolean {
  return transcript.split("\n").flatMap(promptsOf).some(opensSession);
}

export function principlesOf(
  filePath: string,
  exists: (candidate: string) => boolean,
): readonly string[] {
  if (!path.isAbsolute(filePath)) {
    return [];
  }
  const found: string[] = [];
  let dir = path.dirname(filePath);
  for (;;) {
    const candidate = path.join(dir, PRINCIPLE_FILE);
    if (candidate !== filePath && exists(candidate)) {
      found.push(candidate);
    }
    const parent = path.dirname(dir);
    if (parent === dir || exists(path.join(dir, ".git"))) {
      return found;
    }
    dir = parent;
  }
}

export function instruction(principles: readonly string[]): string {
  return `このファイルに効く原則が ${principles.join("、")} にある。読み進めたり変えたりする前に、Read で読む。`;
}
