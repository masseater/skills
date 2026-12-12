import { NodeServices } from "../../../_effect/platform-node/dist/NodeServices.js";
import { Effect, Layer, Runtime, Schema, Stdio } from "../../../effect/dist/index.js";
import { HttpClient } from "../../../effect/dist/http/index.js";

type Platform = NodeServices | HttpClient.HttpClient;

type Run<Provided> = <Success, Failure>(program: Effect.Effect<Success, Failure, Platform | Provided>) => void;
declare const runWithTracingAnd: <Provided, LayerFailure>({ serviceName, services }: Readonly<{
  serviceName: string;
  services: Layer.Layer<Provided, LayerFailure, Platform>;
}>) => Run<Provided>;
declare const runWithTracing: (serviceName: string) => Run<never>;

declare const runMainWith: typeof runWithTracingAnd;

declare const runMain: typeof runWithTracing;
declare const HookBlocked_base: Schema.Class<HookBlocked, Schema.TaggedStruct<"HookBlocked", {
  readonly reason: Schema.String;
}>, import("../../../effect/dist/Cause.js").YieldableError & {
  readonly brand: unique symbol;
}>;

declare class HookBlocked extends HookBlocked_base {
  readonly [Runtime.errorExitCode] = 2;
  readonly [Runtime.errorReported] = false;
}

declare const blockHook: (reason: string) => Effect.Effect<never, HookBlocked>;

declare const readHookInput: <Codec extends Schema.Top>(schema: Codec) => Effect.Effect<Codec["Type"], Schema.SchemaError, Stdio.Stdio | Codec["DecodingServices"]>;

declare const writeHookOutput: <Codec extends Schema.Top>(schema: Codec) => (value: Codec["Type"]) => Effect.Effect<void, never, Stdio.Stdio | Codec["EncodingServices"]>;

declare const runHookWith: <Provided, LayerFailure>({ serviceName, services }: Readonly<{
  serviceName: string;
  services: Layer.Layer<Provided, LayerFailure, Platform>;
}>) => Run<Provided>;

declare const runHook: (serviceName: string) => Run<never>;
export { readHookInput as a, runMain as c, blockHook as i, runMainWith as l, runHookWith as n, writeHookOutput as o, HookBlocked as r, Platform as s, runHook as t };