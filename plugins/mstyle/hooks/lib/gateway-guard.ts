import { Array as Arr, Option, Predicate, Record as Rec, String as Str, pipe } from "effect";

import { denial } from "./tool-call.ts";
import type { HookOutput, ToolCall } from "./tool-call.ts";

export const AI_RUN = "/ai/run";

export const GATEWAY_HEADER = "cf-aig-gateway-id";

export const REASON = `Workers AI の REST \`${AI_RUN}\` を ${GATEWAY_HEADER} なしで呼ぶと AI Gateway を通らず、支出の上限が掛からない。headers に \`${GATEWAY_HEADER}: default\` と \`cf-aig-metadata\`（呼び出し元の名前）を付けてから実行すること。`;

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
  pipe(
    Rec.get(TEXT_FIELDS, toolName),
    Option.getOrElse((): readonly string[] => []),
    Arr.map((field) => toolInput[field]),
    Arr.filter(Predicate.isString),
    Arr.join("\n"),
  );

const isSkippedFile = ({ toolInput }: ToolCall): boolean => {
  const file = toolInput["file_path"];
  return Predicate.isString(file) && NOT_A_CALL_PATH.test(file);
};

const makesRequest = (text: string): boolean => SHELL_CLIENT.test(text) || CODE_CLIENT.test(text);

const callsWithoutGateway = (call: ToolCall): boolean => {
  const text = textOf(call);
  return (
    REST_ENDPOINT.test(text) &&
    !Str.includes(GATEWAY_HEADER)(text) &&
    makesRequest(text) &&
    !isSkippedFile(call)
  );
};

export const gatewayGuard = (call: ToolCall): Option.Option<HookOutput> =>
  Option.liftPredicate(denial(REASON), () => callsWithoutGateway(call));
