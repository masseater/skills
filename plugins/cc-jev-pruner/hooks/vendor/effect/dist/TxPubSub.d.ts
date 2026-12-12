import * as Effect from "./Effect.js";
import type { Inspectable } from "./Inspectable.js";
import type { Pipeable } from "./Pipeable.js";
import type * as Scope from "./Scope.js";
import * as TxQueue from "./TxQueue.js";
declare const TypeId = "~effect/TxPubSub";

export interface TxPubSub<in out A> extends Inspectable, Pipeable {
    readonly [TypeId]: typeof TypeId;
    readonly strategy: "bounded" | "unbounded" | "dropping" | "sliding";
    readonly capacity: number;
}

export declare const bounded: <A = never>(capacity: number) => Effect.Effect<TxPubSub<A>>;

export declare const dropping: <A = never>(capacity: number) => Effect.Effect<TxPubSub<A>>;

export declare const sliding: <A = never>(capacity: number) => Effect.Effect<TxPubSub<A>>;

export declare const unbounded: <A = never>() => Effect.Effect<TxPubSub<A>>;

export declare const capacity: <A>(self: TxPubSub<A>) => number;

export declare const size: <A>(self: TxPubSub<A>) => Effect.Effect<number>;

export declare const isEmpty: <A>(self: TxPubSub<A>) => Effect.Effect<boolean>;

export declare const isNonEmpty: <A>(self: TxPubSub<A>) => Effect.Effect<boolean>;

export declare const isFull: <A>(self: TxPubSub<A>) => Effect.Effect<boolean>;

export declare const isShutdown: <A>(self: TxPubSub<A>) => Effect.Effect<boolean>;

export declare const publish: {
    
    <A>(value: A): (self: TxPubSub<A>) => Effect.Effect<boolean>;
    
    <A>(self: TxPubSub<A>, value: A): Effect.Effect<boolean>;
};

export declare const publishAll: {
    
    <A>(values: Iterable<A>): (self: TxPubSub<A>) => Effect.Effect<boolean>;
    
    <A>(self: TxPubSub<A>, values: Iterable<A>): Effect.Effect<boolean>;
};

export declare const subscribe: <A>(self: TxPubSub<A>) => Effect.Effect<TxQueue.TxQueue<A>, never, Scope.Scope>;

export declare const acquireSubscriber: <A>(self: TxPubSub<A>) => Effect.Effect<TxQueue.TxQueue<A>, never, Effect.Transaction>;

export declare const releaseSubscriber: {
    
    <A>(queue: TxQueue.TxQueue<A>): (self: TxPubSub<A>) => Effect.Effect<void, never, Effect.Transaction>;
    
    <A>(self: TxPubSub<A>, queue: TxQueue.TxQueue<A>): Effect.Effect<void, never, Effect.Transaction>;
};

export declare const shutdown: <A>(self: TxPubSub<A>) => Effect.Effect<void>;

export declare const awaitShutdown: <A>(self: TxPubSub<A>) => Effect.Effect<void>;

export declare const isTxPubSub: (u: unknown) => u is TxPubSub<unknown>;
export {};
