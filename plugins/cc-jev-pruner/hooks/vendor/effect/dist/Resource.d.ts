import * as Effect from "./Effect.js";
import * as Exit from "./Exit.js";
import type { Pipeable } from "./Pipeable.js";
import type * as Schedule from "./Schedule.js";
import type * as Scope from "./Scope.js";
import * as ScopedRef from "./ScopedRef.js";
declare const TypeId: "~effect/Resource";

export interface Resource<in out A, in out E = never> extends Pipeable {
    readonly [TypeId]: typeof TypeId;
    readonly scopedRef: ScopedRef.ScopedRef<Exit.Exit<A, E>>;
    readonly acquire: Effect.Effect<A, E>;
}

export declare const isResource: (u: unknown) => u is Resource<unknown, unknown>;

export declare const manual: <A, E, R>(acquire: Effect.Effect<A, E, R>) => Effect.Effect<Resource<A, E>, never, Scope.Scope | R>;

export declare const auto: <A, E, R, Out, E2, R2>(acquire: Effect.Effect<A, E, R>, policy: Schedule.Schedule<Out, unknown, E2, R2>) => Effect.Effect<Resource<A, E>, never, R | R2 | Scope.Scope>;

export declare const get: <A, E>(self: Resource<A, E>) => Effect.Effect<A, E>;

export declare const refresh: <A, E>(self: Resource<A, E>) => Effect.Effect<void, E>;
export {};
