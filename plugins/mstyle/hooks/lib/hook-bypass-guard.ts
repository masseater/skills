import { checkCommand } from "block-no-verify";
import * as Arr from "effect/Array";
import { pipe } from "effect/Function";
import * as Option from "effect/Option";
import * as Str from "effect/String";
import { parse } from 'shell-quote';
import type { ParseEntry } from 'shell-quote';

export const REASON_HEAD =
  "git フックの迂回は禁止されている。pre-commit や pre-push の verify が落ちたら、迂回せずに落ちた原因を直して正規に通すこと。ネットワークの許可やメモリなど環境の都合で落ちるときも、その環境を直す。";

export interface ToolCall {
  readonly toolName: string;
  readonly toolInput: Readonly<Record<string, unknown>>;
}

type Rule = (call: ToolCall) => Option.Option<string>;

const HOOK_FILE =
  /(?:^|\/)(?:\.git\/hooks|\.vite-hooks|\.husky)(?:\/|$)|(?:^|\/)(?:vite-plus\/hooks-init|husky\/init)\.sh$/u;

const HOOK_RUNTIME_FILE =
  /(?:^|\/)(?:\.git\/hooks|\.vite-hooks\/_|\.husky\/_)(?:\/|$)|(?:^|\/)(?:vite-plus\/hooks-init|husky\/init)\.sh$/u;

const VITE_PLUS_SKIP = /^(?:VP_GIT_HOOKS|VITE_GIT_HOOKS)=0$/u;

const FILE_MUTATORS = new Set([
  "rm",
  "unlink",
  "mv",
  "cp",
  "ln",
  "chmod",
  "truncate",
  "tee",
  "dd",
  "install",
  "sed",
  "perl",
]);

const REDIRECTS = new Set([">", ">>", ">|", "&>", "&>>"]);

const SHELLS = new Set(["sh", "bash", "zsh", "dash"]);

const GITHUB_WRITE_PATH =
  /(?:^|\/)repos\/[^/\s]+\/[^/\s]+\/(?:git\/(?:refs|commits|trees|blobs|tags)|contents)(?:\/|$|\?)/u;

const GH_WRITE_FLAGS = new Set(["-f", "-F", "--field", "--raw-field", "--input"]);

const GITHUB_MCP_WRITE = /^mcp__.*github.*__(?:create_or_update_file|delete_file|push_files)$/iu;

const MAX_NESTING = 4;

const basename = (word: string): string => Str.replace(/^.*\//u, "")(word);

const isWord = (entry: ParseEntry): entry is string => typeof entry === "string";

const opOf = (entry: ParseEntry): Option.Option<string> =>
  typeof entry === "object" && "op" in entry ? Option.some(entry.op) : Option.none();

const SEPARATORS = new Set([";", "&&", "||", "|", "&", "|&", "(", ")", ";;"]);

interface Simple { readonly words: readonly string[]; readonly redirectTargets: readonly string[] }

const simpleCommands = (entries: readonly ParseEntry[]): readonly Simple[] => {
  const commands: Simple[] = [];
  let words: string[] = [];
  let targets: string[] = [];
  let redirecting = false;
  const flush = (): void => {
    if (words.length > 0 || targets.length > 0) {commands.push({ words, redirectTargets: targets });}
    words = [];
    targets = [];
  };
  for (const entry of entries) {
    const op = opOf(entry);
    if (Option.isSome(op)) {
      if (SEPARATORS.has(op.value)) {flush();}
      redirecting = REDIRECTS.has(op.value);
    } else if (isWord(entry)) {
      if (redirecting) {targets.push(entry);}
      else {words.push(entry);}
      redirecting = false;
    }
  }
  flush();
  return commands;
};

const KEEP_VARIABLES = (key: string): string => `$${key}`;

const parseShell = (command: string): readonly ParseEntry[] => parse(command, KEEP_VARIABLES);

const programOf = (
  words: readonly string[],
): Option.Option<{ name: string; args: readonly string[] }> => {
  const start = Arr.findFirstIndex(words, (word) => !/^[A-Za-z_][A-Za-z0-9_]*=/u.test(word));
  return Option.map(start, (index) => ({
    name: basename(words[index] ?? ""),
    args: words.slice(index + 1),
  }));
};

const nestedScripts = (simple: Simple): readonly string[] =>
  pipe(
    programOf(simple.words),
    Option.filter(({ name }) => SHELLS.has(name)),
    Option.flatMap(({ args }) => Arr.get(args, args.indexOf("-c") + 1)),
    Option.filter(() => simple.words.includes("-c")),
    Option.toArray,
  );

const allSimpleCommands = (command: string, depth = 0): readonly Simple[] => {
  const own = simpleCommands(parseShell(command));
  if (depth >= MAX_NESTING) {return own;}
  return [
    ...own,
    ...Arr.flatMap(own, (simple) =>
      Arr.flatMap(nestedScripts(simple), (script) => allSimpleCommands(script, depth + 1)),
    ),
  ];
};

const setsVitePlusSkip = (simple: Simple): boolean =>
  Arr.some(simple.words, (word) => VITE_PLUS_SKIP.test(word));

const touchesHookFile = (simple: Simple): boolean =>
  Arr.some(simple.redirectTargets, (target) => HOOK_FILE.test(target)) ||
  pipe(
    programOf(simple.words),
    Option.exists(
      ({ name, args }) => FILE_MUTATORS.has(name) && Arr.some(args, (arg) => HOOK_FILE.test(arg)),
    ),
  );

const methodOf = (args: readonly string[]): Option.Option<string> => {
  const index = args.findIndex((arg) => arg === "-X" || arg === "--method");
  if (index !== -1) {return Option.map(Arr.get(args, index + 1), Str.toUpperCase);}
  return pipe(
    Arr.findFirst(args, (arg) => /^(?:-X|--method=)./u.test(arg)),
    Option.map((arg) => Str.toUpperCase(arg.replace(/^(?:-X|--method=)/u, ""))),
  );
};

const writesGithubContents = (simple: Simple): boolean =>
  pipe(
    programOf(simple.words),
    Option.exists(({ name, args }) => {
      if (name === "gh" && args[0] === "api") {
        const rest = args.slice(1);
        const method = methodOf(rest).pipe(
          Option.getOrElse(() =>
            Arr.some(rest, (arg) => GH_WRITE_FLAGS.has(arg)) ? "POST" : "GET",
          ),
        );
        return method !== "GET" && Arr.some(rest, (arg) => GITHUB_WRITE_PATH.test(arg));
      }
      if (name === "curl") {
        const method = methodOf(args).pipe(
          Option.getOrElse(() =>
            Arr.some(args, (arg) => /^(?:-d|--data.*|--json|-T|--upload-file)$/u.test(arg))
              ? "POST"
              : "GET",
          ),
        );
        return (
          method !== "GET" &&
          Arr.some(args, (arg) => arg.includes("api.github.com") && GITHUB_WRITE_PATH.test(arg))
        );
      }
      return false;
    }),
  );

const SHELL_RULES: readonly (readonly [(simple: Simple) => boolean, string])[] = [
  [setsVitePlusSkip, "VP_GIT_HOOKS=0 と VITE_GIT_HOOKS=0 は Vite+ の git フックを止める。"],
  [
    touchesHookFile,
    "git フックのファイル（.vite-hooks、.git/hooks、.husky、hooks-init.sh）をシェルで消したり書き換えたりすると、フックが動かなくなる。フックの中身を変えるなら Edit か Write で変え、コミットに含める。",
  ],
  [
    writesGithubContents,
    "GitHub API でファイルや ref を直接書き込むと、ローカルの pre-commit と pre-push を通らない。git でコミットして push すること。",
  ],
];

const commandOf = ({ toolName, toolInput }: ToolCall): Option.Option<string> =>
  toolName === "Bash" && typeof toolInput["command"] === "string"
    ? Option.some(toolInput["command"])
    : Option.none();

const bypassFlags: Rule = (call) =>
  pipe(
    commandOf(call),
    Option.map((command) => checkCommand(command)),
    Option.filter((result) => result.blocked),
    Option.map((result) => result.reason ?? "git フックを迂回するコマンドである。"),
  );

const shellRules: Rule = (call) =>
  pipe(
    commandOf(call),
    Option.map((command) => allSimpleCommands(command)),
    Option.flatMap((commands) => Arr.findFirst(SHELL_RULES, ([test]) => Arr.some(commands, test))),
    Option.map(([, reason]) => reason),
  );

const FILE_TOOLS = new Set(["Write", "Edit", "MultiEdit", "NotebookEdit"]);

const hookRuntimeWrite: Rule = ({ toolName, toolInput }) => {
  const path = toolInput["file_path"] ?? toolInput["notebook_path"];
  return FILE_TOOLS.has(toolName) && typeof path === "string" && HOOK_RUNTIME_FILE.test(path)
    ? Option.some(
        "git が実行するフックの実体（.git/hooks、.vite-hooks/_、.husky/_、hooks-init.sh）は書き換えない。Vite+ が vp config で生成する。",
      )
    : Option.none();
};

const githubMcpWrite: Rule = ({ toolName }) =>
  GITHUB_MCP_WRITE.test(toolName)
    ? Option.some(
        "GitHub の MCP ツールでファイルを直接書き込むと、ローカルの pre-commit と pre-push を通らない。git でコミットして push すること。",
      )
    : Option.none();

const RULES: readonly Rule[] = [bypassFlags, shellRules, hookRuntimeWrite, githubMcpWrite];

export const findBypass = (call: ToolCall): Option.Option<string> =>
  pipe(
    RULES,
    Arr.findFirst((rule) => rule(call)),
  );

export interface HookOutput {
  readonly hookSpecificOutput: {
    readonly hookEventName: "PreToolUse";
    readonly permissionDecision: "deny";
    readonly permissionDecisionReason: string;
  };
}

export const decide = (call: ToolCall): Option.Option<HookOutput> =>
  Option.map(findBypass(call), (detail) => ({
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: "deny",
      permissionDecisionReason: `${REASON_HEAD}\n${detail}`,
    },
  }));
