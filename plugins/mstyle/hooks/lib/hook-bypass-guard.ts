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

/** @hime5 mstyle.hooks.lib.hook-bypass-guard.vite-plus-skips */
const VITE_PLUS_SKIPS: ReadonlySet<string> = new Set(["VP_GIT_HOOKS=0", "VITE_GIT_HOOKS=0"]);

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

/** @hime5 mstyle.hooks.lib.hook-bypass-guard.github-git-resources */
const GITHUB_GIT_RESOURCES: ReadonlySet<string> = new Set([
  "refs",
  "commits",
  "trees",
  "blobs",
  "tags",
]);

/** @hime5 mstyle.hooks.lib.hook-bypass-guard.gh-write-flags */
const GH_WRITE_FLAGS: ReadonlySet<string> = new Set([
  "-f",
  "-F",
  "--field",
  "--raw-field",
  "--input",
]);

/** @hime5 mstyle.hooks.lib.hook-bypass-guard.curl-exact-data-flags */
const CURL_EXACT_DATA_FLAGS: ReadonlySet<string> = new Set(["-d", "--json", "-T", "--upload-file"]);
/** @hime5 mstyle.hooks.lib.hook-bypass-guard.method-flags */
const METHOD_FLAGS: ReadonlySet<string> = new Set(["-X", "--method"]);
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

/** @hime5 mstyle.hooks.lib.hook-bypass-guard.github-mcp-write-suffixes */
const GITHUB_MCP_WRITE_SUFFIXES: readonly string[] = [
  "__create_or_update_file",
  "__delete_file",
  "__push_files",
];

/** @hime5 mstyle.hooks.lib.hook-bypass-guard.file-tools */
const FILE_TOOLS: ReadonlySet<string> = new Set(["Write", "Edit", "MultiEdit", "NotebookEdit"]);

const pathSegments = (file: string): readonly string[] =>
  pipe(file, Str.replaceAll("\\", "/"), Str.split("/"), Arr.filter(Str.isNonEmpty));

/** @hime5 mstyle.hooks.lib.hook-bypass-guard.tail-segments */
const TAIL_SEGMENTS = 2;
/** @hime5 mstyle.hooks.lib.hook-bypass-guard.second-last */
const SECOND_LAST = -2;
/** @hime5 mstyle.hooks.lib.hook-bypass-guard.last */
const LAST = -1;
/** @hime5 mstyle.hooks.lib.hook-bypass-guard.resource-offset */
const RESOURCE_OFFSET = 3;
/** @hime5 mstyle.hooks.lib.hook-bypass-guard.sub-resource-offset */
const SUB_RESOURCE_OFFSET = 4;
/** @hime5 mstyle.hooks.lib.hook-bypass-guard.heads-offset */
const HEADS_OFFSET = 5;

const hasConsecutiveSegments = (
  segments: readonly string[],
  first: string,
  second: string,
): boolean => {
  for (let index = 0; index + NEXT < segments.length; index += NEXT) {
    if (segments[index] === first && segments[index + NEXT] === second) {
      return true;
    }
  }
  return false;
};

const endsWithSegments = (segments: readonly string[], first: string, second: string): boolean =>
  segments.length >= TAIL_SEGMENTS &&
  segments.at(SECOND_LAST) === first &&
  segments.at(LAST) === second;

const isHookFile = (file: string): boolean => {
  const segments = pathSegments(file);
  return (
    hasConsecutiveSegments(segments, ".git", "hooks") ||
    Arr.contains(segments, ".vite-hooks") ||
    Arr.contains(segments, ".husky") ||
    endsWithSegments(segments, "vite-plus", "hooks-init.sh") ||
    endsWithSegments(segments, "husky", "init.sh")
  );
};

const isHookRuntimeFile = (file: string): boolean => {
  const segments = pathSegments(file);
  return (
    hasConsecutiveSegments(segments, ".git", "hooks") ||
    hasConsecutiveSegments(segments, ".vite-hooks", "_") ||
    hasConsecutiveSegments(segments, ".husky", "_") ||
    endsWithSegments(segments, "vite-plus", "hooks-init.sh") ||
    endsWithSegments(segments, "husky", "init.sh")
  );
};

const apiPathnameSegments = (arg: string): readonly string[] => {
  if (URL.canParse(arg)) {
    return pathSegments(new URL(arg).pathname);
  }
  return pipe(
    arg,
    Str.split("?"),
    Arr.head,
    Option.getOrElse(() => arg),
    pathSegments,
  );
};

const isGithubWritePath = (arg: string): boolean => {
  const segments = apiPathnameSegments(arg);
  for (let index = 0; index + RESOURCE_OFFSET < segments.length; index += NEXT) {
    if (segments[index] === "repos") {
      const resource = segments[index + RESOURCE_OFFSET];
      if (resource === "contents") {
        return true;
      }
      if (
        resource === "git" &&
        Option.exists(Arr.get(segments, index + SUB_RESOURCE_OFFSET), (subResource) =>
          GITHUB_GIT_RESOURCES.has(subResource),
        )
      ) {
        return true;
      }
    }
  }
  return false;
};

const isBranchRef = (arg: string): boolean => {
  const segments = apiPathnameSegments(arg);
  for (let index = 0; index + HEADS_OFFSET < segments.length; index += NEXT) {
    if (
      segments[index] === "repos" &&
      segments[index + RESOURCE_OFFSET] === "git" &&
      segments[index + SUB_RESOURCE_OFFSET] === "refs" &&
      segments[index + HEADS_OFFSET] === "heads"
    ) {
      return true;
    }
  }
  return false;
};

const isCurlDataFlag = (arg: string): boolean =>
  CURL_EXACT_DATA_FLAGS.has(arg) || Str.startsWith("--data")(arg);

const isGithubMcpWrite = (toolName: string): boolean => {
  const lower = Str.toLowerCase(toolName);
  return (
    Str.startsWith("mcp__")(lower) &&
    Str.includes("github")(lower) &&
    pipe(
      GITHUB_MCP_WRITE_SUFFIXES,
      Arr.some((suffix) => Str.endsWith(suffix)(lower)),
    )
  );
};

const anyMatches = (values: readonly string[], test: (value: string) => boolean): boolean =>
  pipe(values, Arr.some(test));

const setsVitePlusSkip = (simple: Simple): boolean =>
  anyMatches(simple.words, (word) => VITE_PLUS_SKIPS.has(word));

const mutatesHookFile = (program: Program): boolean =>
  FILE_MUTATORS.has(program.name) && anyMatches(program.args, isHookFile);

const touchesHookFile = (simple: Simple): boolean =>
  anyMatches(simple.redirectTargets, isHookFile) ||
  Option.exists(programOf(simple.words), mutatesHookFile);

const separateMethod = (args: readonly string[]): Option.Option<string> =>
  pipe(
    Arr.findFirstIndex(args, (arg) => METHOD_FLAGS.has(arg)),
    Option.flatMap((at) => Arr.get(args, at + NEXT)),
  );

const joinedMethod = (args: readonly string[]): Option.Option<string> =>
  pipe(
    args,
    Arr.findFirst((arg) => {
      if (Str.startsWith("-X")(arg) && arg.length > "-X".length) {
        return Option.some(Str.slice("-X".length)(arg));
      }
      if (Str.startsWith("--method=")(arg) && arg.length > "--method=".length) {
        return Option.some(Str.slice("--method=".length)(arg));
      }
      return Option.none();
    }),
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
    isGithubWritePath(arg) && !(method === DELETE && isBranchRef(arg));

const ghWrites = (args: readonly string[]): boolean => {
  const rest = Arr.drop(args, NEXT);
  const method = methodOf(
    rest,
    anyMatches(rest, (arg) => GH_WRITE_FLAGS.has(arg)),
  );
  return method !== GET && anyMatches(rest, writesUnverifiedContent(method));
};

const curlWrites = (args: readonly string[]): boolean => {
  const method = methodOf(args, anyMatches(args, isCurlDataFlag));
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
    () => FILE_TOOLS.has(toolName) && Option.exists(filePathOf(toolInput), isHookRuntimeFile),
  );

const githubMcpWrite: Rule = ({ toolName }) =>
  Option.liftPredicate(
    "GitHub の MCP ツールでファイルを直接書き込むと、ローカルの pre-commit と pre-push を通らない。git でコミットして push すること。",
    () => isGithubMcpWrite(toolName),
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
