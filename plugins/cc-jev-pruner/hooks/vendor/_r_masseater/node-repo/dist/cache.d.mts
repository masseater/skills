import { Effect, Schema } from "../../../effect/dist/index.js";
declare const CacheRootError_base: Schema.Class<CacheRootError, Schema.TaggedStruct<"CacheRootError", {
  readonly message: Schema.String;
}>, import("../../../effect/dist/Cause.js").YieldableError & {
  readonly brand: unique symbol;
}>;
export declare class CacheRootError extends CacheRootError_base {}

export declare const CACHE_DIRECTORY_NAME = ".cache";
export declare const cacheRootEffect: (segments: readonly string[]) => Effect.Effect<string, CacheRootError>;
export {};