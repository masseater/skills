
import * as Effect from "./Effect.js";
import type { Inspectable } from "./Inspectable.js";
import type { Option } from "./Option.js";
import type { Pipeable } from "./Pipeable.js";
import type { Result } from "./Result.js";
import * as TxRef from "./TxRef.js";
declare const TypeId = "~effect/TxDeferred";

export interface TxDeferred<in out A, in out E = never> extends Inspectable, Pipeable {
    readonly [TypeId]: typeof TypeId;
    readonly ref: TxRef.TxRef<Option<Result<A, E>>>;
}

export declare const make: <A, E = never>() => Effect.Effect<TxDeferred<A, E>>;

declare const await_: <A, E>(self: TxDeferred<A, E>) => Effect.Effect<A, E>;
export { 

await_ as await };

export declare const poll: <A, E>(self: TxDeferred<A, E>) => Effect.Effect<Option<Result<A, E>>>;

export declare const done: {
    
    <A, E>(result: Result<A, E>): (self: TxDeferred<A, E>) => Effect.Effect<boolean>;
    
    <A, E>(self: TxDeferred<A, E>, result: Result<A, E>): Effect.Effect<boolean>;
};

export declare const succeed: {
    
    <A>(value: A): <E>(self: TxDeferred<A, E>) => Effect.Effect<boolean>;
    
    <A, E>(self: TxDeferred<A, E>, value: A): Effect.Effect<boolean>;
};

export declare const fail: {
    
    <E>(error: E): <A>(self: TxDeferred<A, E>) => Effect.Effect<boolean>;
    
    <A, E>(self: TxDeferred<A, E>, error: E): Effect.Effect<boolean>;
};

export declare const isTxDeferred: (u: unknown) => u is TxDeferred<unknown, unknown>;
