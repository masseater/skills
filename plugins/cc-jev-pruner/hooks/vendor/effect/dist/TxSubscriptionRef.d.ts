
import * as Effect from "./Effect.js";
import type { Inspectable } from "./Inspectable.js";
import type { Pipeable } from "./Pipeable.js";
import type * as Scope from "./Scope.js";
import * as Stream from "./Stream.js";
import * as TxQueue from "./TxQueue.js";
declare const TypeId = "~effect/TxSubscriptionRef";

export interface TxSubscriptionRef<in out A> extends Inspectable, Pipeable {
    readonly [TypeId]: typeof TypeId;
}

export declare const make: <A>(value: A) => Effect.Effect<TxSubscriptionRef<A>>;

export declare const get: <A>(self: TxSubscriptionRef<A>) => Effect.Effect<A>;

export declare const modify: {
    
    <A, B>(f: (current: A) => [returnValue: B, newValue: A]): (self: TxSubscriptionRef<A>) => Effect.Effect<B>;
    
    <A, B>(self: TxSubscriptionRef<A>, f: (current: A) => [returnValue: B, newValue: A]): Effect.Effect<B>;
};

export declare const set: {
    
    <A>(value: A): (self: TxSubscriptionRef<A>) => Effect.Effect<void>;
    
    <A>(self: TxSubscriptionRef<A>, value: A): Effect.Effect<void>;
};

export declare const update: {
    
    <A>(f: (current: A) => A): (self: TxSubscriptionRef<A>) => Effect.Effect<void>;
    
    <A>(self: TxSubscriptionRef<A>, f: (current: A) => A): Effect.Effect<void>;
};

export declare const getAndSet: {
    
    <A>(value: A): (self: TxSubscriptionRef<A>) => Effect.Effect<A>;
    
    <A>(self: TxSubscriptionRef<A>, value: A): Effect.Effect<A>;
};

export declare const getAndUpdate: {
    
    <A>(f: (current: A) => A): (self: TxSubscriptionRef<A>) => Effect.Effect<A>;
    
    <A>(self: TxSubscriptionRef<A>, f: (current: A) => A): Effect.Effect<A>;
};

export declare const updateAndGet: {
    
    <A>(f: (current: A) => A): (self: TxSubscriptionRef<A>) => Effect.Effect<A>;
    
    <A>(self: TxSubscriptionRef<A>, f: (current: A) => A): Effect.Effect<A>;
};

export declare const changes: <A>(self: TxSubscriptionRef<A>) => Effect.Effect<TxQueue.TxQueue<A>, never, Scope.Scope>;

export declare const changesStream: <A>(self: TxSubscriptionRef<A>) => Stream.Stream<A, never, never>;

export declare const isTxSubscriptionRef: (u: unknown) => u is TxSubscriptionRef<unknown>;
export {};
