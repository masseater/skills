
import * as Effect from "./Effect.js";
import { type LazyArg } from "./Function.js";
import type { Pipeable } from "./Pipeable.js";
import * as Scope from "./Scope.js";
import * as Synchronized from "./SynchronizedRef.js";
declare const TypeId = "~effect/ScopedRef";

export interface ScopedRef<in out A> extends Pipeable {
    readonly [TypeId]: typeof TypeId;
    readonly backing: Synchronized.SynchronizedRef<readonly [Scope.Closeable, A]>;
}

export declare const fromAcquire: <A, E, R>(acquire: Effect.Effect<A, E, R>) => Effect.Effect<ScopedRef<A>, E, Scope.Scope | R>;

export declare const getUnsafe: <A>(self: ScopedRef<A>) => A;

export declare const get: <A>(self: ScopedRef<A>) => Effect.Effect<A>;

export declare const make: <A>(evaluate: LazyArg<A>) => Effect.Effect<ScopedRef<A>, never, Scope.Scope>;

export declare const set: {
    
    <A, R, E>(acquire: Effect.Effect<A, E, R>): (self: ScopedRef<A>) => Effect.Effect<void, E, Exclude<R, Scope.Scope>>;
    
    <A, R, E>(self: ScopedRef<A>, acquire: Effect.Effect<A, E, R>): Effect.Effect<void, E, Exclude<R, Scope.Scope>>;
};
export {};
