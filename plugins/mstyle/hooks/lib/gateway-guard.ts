import { Option, Predicate, String as Str, pipe } from "effect";

import { denial } from "./tool-call.ts";
import type { HookOutput, ToolCall } from "./tool-call.ts";

export const AI_RUN = "/ai/run";

export const GATEWAY_HEADER = "cf-aig-gateway-id";

export const REASON = `Workers AI の REST \`${AI_RUN}\` を ${GATEWAY_HEADER} なしで呼ぶと AI Gateway を通らず、支出の上限が掛からない。headers に \`${GATEWAY_HEADER}: default\` と \`cf-aig-metadata\`（呼び出し元の名前）を付けてから実行すること。`;

const REST_ENDPOINT = /accounts\/[^\s"'`/]+\/ai\/run(?![\w-])/u;

const SHELL_CLIENT = /(?:^|[;&|(`\n])\s*(?:sudo\s+)?(?:curl|wget|http|https|xh)\s/u;

const CODE_CLIENT = /\b(?:fetch|axios(?:\.\w+)?|got|ky)\s*\(|HttpClientRequest\.\w+\(/u;

const commandOf = ({ toolName, toolInput: { command } }: ToolCall): string =>
  pipe(
    Option.liftPredicate(command, Predicate.isString),
    Option.filter(() => toolName === "Bash"),
    Option.getOrElse(() => ""),
  );

const makesRequest = (text: string): boolean => SHELL_CLIENT.test(text) || CODE_CLIENT.test(text);

const callsWithoutGateway = (call: ToolCall): boolean => {
  const command = commandOf(call);
  return (
    REST_ENDPOINT.test(command) && !Str.includes(GATEWAY_HEADER)(command) && makesRequest(command)
  );
};

export const gatewayGuard = (call: ToolCall): Option.Option<HookOutput> =>
  Option.liftPredicate(denial(REASON), () => callsWithoutGateway(call));
