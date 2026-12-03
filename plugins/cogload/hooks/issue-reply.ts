import type { ToolCallInput, ToolCallResult } from "claude-code";

import { pluginName } from "./engine.ts";
import { fieldsOf } from "./tool-input.ts";
import { Effect, Predicate } from "./vendor/effect.js";

export const BODY_REQUEST = "so that the body alone tells the current state";

const COMMENTS_ENDPOINT = /\brepos\/[^/\s]+\/[^/\s]+\/issues\/\d+\/comments\b/u;
const READ_METHOD = /(?:-X|--method)[\s=]+GET\b/u;
const BODY_FIELD = /(?:-[fF]|--field|--raw-field)[\s=]+body=|--input\b/u;
const API_CALL = /\bgh\s+api\b/u;
const CLI_COMMENT = /\bgh\s+(?:issue|pr)\s+comment\b/u;
const MCP_COMMENT = /^mcp__.*github.*__add_issue_comment$/u;

const isApiReply = (command: string): boolean =>
  API_CALL.test(command) &&
  COMMENTS_ENDPOINT.test(command) &&
  BODY_FIELD.test(command) &&
  !READ_METHOD.test(command);

export const isIssueReply = (event: ToolCallInput): boolean => {
  if (MCP_COMMENT.test(event.tool)) {
    return true;
  }
  const { command } = fieldsOf(event);
  if (event.tool !== "Bash" || Predicate.isUndefined(command)) {
    return false;
  }
  return CLI_COMMENT.test(command) || isApiReply(command);
};

const bodyRequest = (name: string): string =>
  `${name}: you posted a reply on a GitHub issue or pull request. If you wrote that issue or pull request, rewrite its body with what the reply adds ${BODY_REQUEST}, without an addendum or update section, since the edit history keeps how it changed. Then delete the reply.`;

export const withBodyRequest = Effect.fn("withBodyRequest")(function* withBodyRequest(
  event: ToolCallInput,
  result: ToolCallResult,
) {
  if (!isIssueReply(event) || result.isError === true || typeof result.deny === "string") {
    return result;
  }
  const name = yield* pluginName();
  return { ...result, context: [...(result.context ?? []), bodyRequest(name)] };
});
