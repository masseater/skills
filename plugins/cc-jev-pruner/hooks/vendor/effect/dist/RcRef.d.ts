
import type * as Duration from "./Duration.js";
import type * as Effect from "./Effect.js";
import type { Pipeable } from "./Pipeable.js";
import type { Scope } from "./Scope.js";
import type * as Types from "./Types.js";
declare const TypeId = "~effect/RcRef";

export interface RcRef<out A, out E = never> extends Pipeable {
    readonly [TypeId]: RcRef.Variance<A, E>;
}

export declare namespace RcRef {
    
    interface Variance<A, E> {
        readonly _A: Types.Covariant<A>;
        readonly _E: Types.Covariant<E>;
    }
}

export declare const make: <A, E, R>(options: {
    readonly acquire: Effect.Effect<A, E, R>;
    
    readonly idleTimeToLive?: Duration.Input | undefined;
}) => Effect.Effect<RcRef<A, E>, never, R | Scope>;

export declare const get: <A, E>(self: RcRef<A, E>) => Effect.Effect<A, E, Scope>;

export declare const invalidate: <A, E>(self: RcRef<A, E>) => Effect.Effect<void>;
export {};
