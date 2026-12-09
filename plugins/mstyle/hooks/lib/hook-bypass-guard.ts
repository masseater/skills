import { checkCommand } from "block-no-verify";
import { Array as Arr, Option, Predicate, Record as Rec, String as Str, pipe } from "effect";

import { allSimpleCommands, programOf } from "./shell-commands.ts";
import type { Program, Simple } from "./shell-commands.ts";
import { denial } from "./tool-call.ts";
import type { HookOutput, ToolCall } from "./tool-call.ts";

/** @hime5 mstyle.hooks.lib.hook-bypass-guard.reason-head */
export const REASON_HEAD =
  "git フックの迂回は禁止されている。pre-commit や pre-push の verify が落ちたら、迂回せずに落ちた原因を直して正規に通すこと。ネットワークの許可やメモリなど環境の都合で落ちるときも、その環境を直す。";

/** @hime5 mstyle.hooks.lib.hook-bypass-guard.rule */
type Rule = (call: ToolCall) => Option.Option<string>;

/** @hime5 mstyle.hooks.lib.hook-bypass-guard.hook-file */
const HOOK_FILE =
  /(?:^|\/)(?:\.git\/hooks|\.vite-hooks|\.husky)(?:\/|$)|(?:^|\/)(?:vite-plus\/hooks-init|husky\/init)\.sh$/u;

/** @hime5 mstyle.hooks.lib.hook-bypass-guard.hook-runtime-file */
const HOOK_RUNTIME_FILE =
  /(?:^|\/)(?:\.git\/hooks|\.vite-hooks\/_|\.husky\/_)(?:\/|$)|(?:^|\/)(?:vite-plus\/hooks-init|husky\/init)\.sh$/u;

/** @hime5 mstyle.hooks.lib.hook-bypass-guard.vite-plus-skip */
const VITE_PLUS_SKIP = /^(?:VP_GIT_HOOKS|VITE_GIT_HOOKS)=0$/u;

/** @hime5 mstyle.hooks.lib.hook-bypass-guard.file-mutators */
const FILE_MUTATORS: ReadonlySet<string> = new Set([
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

/** @hime5 mstyle.hooks.lib.hook-bypass-guard.github-write-path */
const GITHUB_WRITE_PATH =
  /(?:^|\/)repos\/[^/\s]+\/[^/\s]+\/(?:git\/(?:refs|commits|trees|blobs|tags)|contents)(?:\/|$|\?)/u;

/** @hime5 mstyle.hooks.lib.hook-bypass-guard.branch-ref */
const BRANCH_REF = /(?:^|\/)repos\/[^/\s]+\/[^/\s]+\/git\/refs\/heads\//u;

/** @hime5 mstyle.hooks.lib.hook-bypass-guard.gh-write-flags */
const GH_WRITE_FLAGS: ReadonlySet<string> = new Set([
  "-f",
  "-F",
  "--field",
  "--raw-field",
  "--input",
]);

/** @hime5 mstyle.hooks.lib.hook-bypass-guard.curl-data-flag */
const CURL_DATA_FLAG = /^(?:-d|--data.*|--json|-T|--upload-file)$/u;
/** @hime5 mstyle.hooks.lib.hook-bypass-guard.method-flags */
const METHOD_FLAGS: ReadonlySet<string> = new Set(["-X", "--method"]);
/** @hime5 mstyle.hooks.lib.hook-bypass-guard.joined-method */
const JOINED_METHOD = /^(?:-X|--method=)./u;
/** @hime5 mstyle.hooks.lib.hook-bypass-guard.method-prefix */
const METHOD_PREFIX = /^(?:-X|--method=)/u;
/** @hime5 mstyle.hooks.lib.hook-bypass-guard.github-api-host */
const GITHUB_API_HOST = "api.github.com";
/** @hime5 mstyle.hooks.lib.hook-bypass-guard.get */
const GET = "GET";
/** @hime5 mstyle.hooks.lib.hook-bypass-guard.delete */
const DELETE = "DELETE";
/** @hime5 mstyle.hooks.lib.hook-bypass-guard.post */
const POST = "POST";
/** @hime5 mstyle.hooks.lib.hook-bypass-guard.next */
const NEXT = 1;

/** @hime5 mstyle.hooks.lib.hook-bypass-guard.github-mcp-write */
const GITHUB_MCP_WRITE = /^mcp__.*github.*__(?:create_or_update_file|delete_file|push_files)$/iu;

/** @hime5 mstyle.hooks.lib.hook-bypass-guard.file-tools */
const FILE_TOOLS: ReadonlySet<string> = new Set(["Write", "Edit", "MultiEdit", "NotebookEdit"]);

const anyMatches = (values: readonly string[], test: (value: string) => boolean): boolean =>
  pipe(
    values,
    Arr.some((value) => test(value)),
  );

const setsVitePlusSkip = (simple: Simple): boolean =>
  anyMatches(simple.words, (word) => VITE_PLUS_SKIP.test(word));

const mutatesHookFile = (program: Program): boolean =>
  FILE_MUTATORS.has(program.name) && anyMatches(program.args, (arg) => HOOK_FILE.test(arg));

const touchesHookFile = (simple: Simple): boolean =>
  anyMatches(simple.redirectTargets, (target) => HOOK_FILE.test(target)) ||
  Option.exists(programOf(simple.words), mutatesHookFile);

const separateMethod = (args: readonly string[]): Option.Option<string> =>
  pipe(
    Arr.findFirstIndex(args, (arg) => METHOD_FLAGS.has(arg)),
    Option.flatMap((at) => Arr.get(args, at + NEXT)),
  );

const joinedMethod = (args: readonly string[]): Option.Option<string> =>
  pipe(
    Arr.findFirst(args, (arg) => JOINED_METHOD.test(arg)),
    Option.map((arg) => Str.replace(METHOD_PREFIX, "")(arg)),
  );

const methodOf = (args: readonly string[], sendsData: boolean): string =>
  pipe(
    separateMethod(args),
    Option.orElse(() => joinedMethod(args)),
    Option.map(Str.toUpperCase),
    Option.getOrElse(() => {
      if (sendsData) {
        return POST;
      }
      return GET;
    }),
  );

const writesUnverifiedContent =
  (method: string) =>
  (arg: string): boolean =>
    GITHUB_WRITE_PATH.test(arg) && !(method === DELETE && BRANCH_REF.test(arg));

const ghWrites = (args: readonly string[]): boolean => {
  const rest = Arr.drop(args, NEXT);
  const method = methodOf(
    rest,
    anyMatches(rest, (arg) => GH_WRITE_FLAGS.has(arg)),
  );
  return method !== GET && anyMatches(rest, writesUnverifiedContent(method));
};

const curlWrites = (args: readonly string[]): boolean => {
  const method = methodOf(
    args,
    anyMatches(args, (arg) => CURL_DATA_FLAG.test(arg)),
  );
  return (
    method !== GET &&
    anyMatches(
      args,
      (arg) => Str.includes(GITHUB_API_HOST)(arg) && writesUnverifiedContent(method)(arg),
    )
  );
};

const programWrites = (program: Program): boolean => {
  if (program.name === "gh" && Option.contains(Arr.head(program.args), "api")) {
    return ghWrites(program.args);
  }
  if (program.name === "curl") {
    return curlWrites(program.args);
  }
  return false;
};

const writesGithubContents = (simple: Simple): boolean =>
  Option.exists(programOf(simple.words), programWrites);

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
  pipe(
    Rec.get(toolInput, "command"),
    Option.filter(Predicate.isString),
    Option.filter(() => toolName === "Bash"),
  );

const bypassFlags: Rule = (call) =>
  pipe(
    commandOf(call),
    Option.map((command) => checkCommand(command)),
    Option.filter((result) => result.blocked),
    Option.map((result) =>
      Option.getOrElse(
        Option.fromNullishOr(result.reason),
        () => "git フックを迂回するコマンドである。",
      ),
    ),
  );

const brokenRule = (commands: readonly Simple[]): Option.Option<string> =>
  pipe(
    Arr.findFirst(SHELL_RULES, ([test]) =>
      pipe(
        commands,
        Arr.some((simple) => test(simple)),
      ),
    ),
    Option.map(([, reason]) => reason),
  );

const shellRules: Rule = (call) =>
  pipe(
    commandOf(call),
    Option.map((command) => allSimpleCommands(command)),
    Option.flatMap(brokenRule),
  );

const filePathOf = (toolInput: ToolCall["toolInput"]): Option.Option<string> =>
  pipe(
    Rec.get(toolInput, "file_path"),
    Option.orElse(() => Rec.get(toolInput, "notebook_path")),
    Option.filter(Predicate.isString),
  );

const hookRuntimeWrite: Rule = ({ toolName, toolInput }) =>
  Option.liftPredicate(
    "git が実行するフックの実体（.git/hooks、.vite-hooks/_、.husky/_、hooks-init.sh）は書き換えない。Vite+ が vp config で生成する。",
    () =>
      FILE_TOOLS.has(toolName) &&
      Option.exists(filePathOf(toolInput), (file) => HOOK_RUNTIME_FILE.test(file)),
  );

const githubMcpWrite: Rule = ({ toolName }) =>
  Option.liftPredicate(
    "GitHub の MCP ツールでファイルを直接書き込むと、ローカルの pre-commit と pre-push を通らない。git でコミットして push すること。",
    () => GITHUB_MCP_WRITE.test(toolName),
  );

const RULES: readonly Rule[] = [bypassFlags, shellRules, hookRuntimeWrite, githubMcpWrite];

export const findBypass = (call: ToolCall): Option.Option<string> =>
  pipe(
    RULES,
    Arr.findFirst((rule) => rule(call)),
  );

export const hookBypassGuard = (call: ToolCall): Option.Option<HookOutput> =>
  pipe(
    findBypass(call),
    Option.map((detail) => denial(`${REASON_HEAD}\n${detail}`)),
  );
