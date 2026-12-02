import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { cacheRootOf } from "@r_masseater/masseater-utils/plugin-kit";
import * as Arr from "effect/Array";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import { isObject, isString } from "effect/Predicate";
import { decide as gatewayGuard } from "./lib/gateway-guard.ts";
import { decide as hookBypassGuard, type ToolCall } from "./lib/hook-bypass-guard.ts";
import { CACHE_SEGMENTS, decide as principleGuard } from "./lib/principle-guard.ts";

const toolCallOf = (input: unknown): ToolCall => {
  const record = isObject(input) ? input : {};
  return {
    toolName: isString(record["tool_name"]) ? record["tool_name"] : "",
    toolInput: isObject(record["tool_input"]) ? record["tool_input"] : {},
  };
};

const input: unknown = JSON.parse(readFileSync(0, "utf8"));
const sessionId =
  isObject(input) && isString(input["session_id"]) ? path.basename(input["session_id"]) : "";
const inPrincipleSession =
  sessionId !== "" && existsSync(path.join(await cacheRootOf(CACHE_SEGMENTS), sessionId));

const GUARDS: readonly ((call: ToolCall) => Option.Option<unknown>)[] = [
  hookBypassGuard,
  (call) => Option.fromUndefinedOr(gatewayGuard(call)),
  (call) => Option.fromUndefinedOr(principleGuard(call, inPrincipleSession)),
];

const program = Effect.gen(function* preToolGuard() {
  const call = toolCallOf(input);
  const output = Arr.findFirst(GUARDS, (guard) => guard(call));
  if (Option.isSome(output)) {
    yield* Effect.sync(() => process.stdout.write(JSON.stringify(output.value)));
  }
});

Effect.runSync(program);
