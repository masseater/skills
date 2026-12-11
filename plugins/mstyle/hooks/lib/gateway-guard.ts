import { Array as Arr, Option, Predicate, String as Str, pipe } from "effect";

import { allSimpleCommands, programOf } from "./shell-commands.ts";
import { denial } from "./tool-call.ts";
import type { HookOutput, ToolCall } from "./tool-call.ts";

/** @hime5 mstyle.hooks.lib.gateway-guard.ai-run */
export const AI_RUN = "/ai/run";

/** @hime5 mstyle.hooks.lib.gateway-guard.gateway-header */
export const GATEWAY_HEADER = "cf-aig-gateway-id";

/** @hime5 mstyle.hooks.lib.gateway-guard.reason */
export const REASON = `Workers AI の REST \`${AI_RUN}\` を ${GATEWAY_HEADER} なしで呼ぶと AI Gateway を通らず、支出の上限が掛からない。headers に \`${GATEWAY_HEADER}: default\` と \`cf-aig-metadata\`（呼び出し元の名前）を付けてから実行すること。`;

/** @hime5 mstyle.hooks.lib.gateway-guard.shell-clients */
const SHELL_CLIENTS: ReadonlySet<string> = new Set(["curl", "wget", "http", "https", "xh"]);

/** @hime5 mstyle.hooks.lib.gateway-guard.code-client-markers */
const CODE_CLIENT_MARKERS: readonly string[] = [
  "fetch(",
  "fetch (",
  "axios(",
  "axios.",
  "got(",
  "ky(",
  "HttpClientRequest.",
];

const commandOf = ({ toolName, toolInput: { command } }: ToolCall): string =>
  pipe(
    Option.liftPredicate(command, Predicate.isString),
    Option.filter(() => toolName === "Bash"),
    Option.getOrElse(() => ""),
  );

/** @hime5 mstyle.hooks.lib.gateway-guard.step */
const STEP = 1;
/** @hime5 mstyle.hooks.lib.gateway-guard.account-offset */
const ACCOUNT_OFFSET = 1;
/** @hime5 mstyle.hooks.lib.gateway-guard.ai-offset */
const AI_OFFSET = 2;
/** @hime5 mstyle.hooks.lib.gateway-guard.run-offset */
const RUN_OFFSET = 3;

const hasRestEndpointPath = (pathname: string): boolean => {
  const parts = pipe(pathname, Str.split("/"), Arr.filter(Str.isNonEmpty));
  for (let index = 0; index + RUN_OFFSET < parts.length; index += STEP) {
    if (
      parts[index] === "accounts" &&
      Str.isNonEmpty(parts[index + ACCOUNT_OFFSET] ?? "") &&
      parts[index + AI_OFFSET] === "ai" &&
      parts[index + RUN_OFFSET] === "run"
    ) {
      return true;
    }
  }
  return false;
};

const tokenHasRestEndpoint = (token: string): boolean => {
  if (!Str.includes("accounts/")(token) || !Str.includes(AI_RUN)(token)) {
    return false;
  }
  if (URL.canParse(token)) {
    return hasRestEndpointPath(new URL(token).pathname);
  }
  const index = Str.indexOf("accounts/")(token);
  if (Option.isNone(index)) {
    return false;
  }
  const tail = Str.slice(index.value)(token);
  const pathPart = pipe(
    Str.split("?")(tail),
    Arr.head,
    Option.map((part) => Arr.head(Str.split("#")(part)).pipe(Option.getOrElse(() => part))),
    Option.getOrElse(() => tail),
  );
  return hasRestEndpointPath(pathPart);
};

const hasRestEndpoint = (command: string): boolean => {
  if (!Str.includes("accounts/")(command) || !Str.includes(AI_RUN)(command)) {
    return false;
  }
  const words = pipe(
    allSimpleCommands(command),
    Arr.flatMap((simple) => simple.words),
  );
  return pipe(
    words,
    Arr.some((word) => pipe(word, Str.split(/\s+/u), Arr.some(tokenHasRestEndpoint))),
  );
};

const invokesShellClient = (command: string): boolean =>
  pipe(
    allSimpleCommands(command),
    Arr.some((simple) =>
      Option.exists(programOf(simple.words), (program) => {
        if (SHELL_CLIENTS.has(program.name)) {
          return true;
        }
        if (program.name === "sudo") {
          return Option.exists(programOf(program.args), (inner) => SHELL_CLIENTS.has(inner.name));
        }
        return false;
      }),
    ),
  );

const invokesCodeClient = (command: string): boolean =>
  pipe(
    CODE_CLIENT_MARKERS,
    Arr.some((marker) => Str.includes(marker)(command)),
  );

const callsWithoutGateway = (call: ToolCall): boolean => {
  const command = commandOf(call);
  return (
    hasRestEndpoint(command) &&
    !Str.includes(GATEWAY_HEADER)(command) &&
    (invokesShellClient(command) || invokesCodeClient(command))
  );
};

export const gatewayGuard = (call: ToolCall): Option.Option<HookOutput> =>
  Option.liftPredicate(denial(REASON), () => callsWithoutGateway(call));
