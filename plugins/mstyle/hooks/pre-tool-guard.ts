import { readFileSync } from "node:fs";
import * as Arr from "effect/Array";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import { isObject, isString } from "effect/Predicate";
import { decide as gatewayGuard } from "./lib/gateway-guard.ts";
import { decide as hookBypassGuard, type ToolCall } from "./lib/hook-bypass-guard.ts";

const toolCallOf = (input: unknown): ToolCall => {
  const record = isObject(input) ? input : {};
  return {
    toolName: isString(record["tool_name"]) ? record["tool_name"] : "",
    toolInput: isObject(record["tool_input"]) ? record["tool_input"] : {},
  };
};

const GUARDS: readonly ((call: ToolCall) => Option.Option<unknown>)[] = [
  hookBypassGuard,
  (call) => Option.fromUndefinedOr(gatewayGuard(call)),
];

const program = Effect.gen(function* preToolGuard() {
  const input = yield* Effect.try(() => JSON.parse(readFileSync(0, "utf8")) as unknown);
  const call = toolCallOf(input);
  const output = Arr.findFirst(GUARDS, (guard) => guard(call));
  if (Option.isSome(output)) {
    yield* Effect.sync(() => process.stdout.write(JSON.stringify(output.value)));
  }
});

Effect.runSync(program);
