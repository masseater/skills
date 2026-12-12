import { Effect, Schema } from "../../../effect/dist/index.js";
declare const CacheRootError_base: Schema.Class<CacheRootError, Schema.TaggedStruct<"CacheRootError", {
  readonly message: Schema.String;
}>, import("../../../effect/dist/Cause.js").YieldableError & {
  readonly brand: unique symbol;
}>;
declare class CacheRootError extends CacheRootError_base {}
declare const CACHE_DIRECTORY_NAME = ".cache";
declare const cacheRootEffect: (segments: readonly string[]) => Effect.Effect<string, CacheRootError>;
export { CacheRootError as n, cacheRootEffect as r, CACHE_DIRECTORY_NAME as t };